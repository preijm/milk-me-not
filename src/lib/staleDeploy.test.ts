import { describe, expect, it } from "vitest";
import { RELOADED_KEY, shouldReload } from "./staleDeploy";

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  } as unknown as Storage;
};

describe("shouldReload", () => {
  it("reloads the first time a chunk fails to load", () => {
    const s = memory();
    expect(shouldReload(s, 1_000_000)).toBe(true);
    expect(s.getItem(RELOADED_KEY)).toBe("1000000");
  });

  // If the reload did not fix it, the reader should see the error page, not
  // a page that reloads itself forever.
  it("does not reload again straight after reloading", () => {
    const s = memory();
    shouldReload(s, 1_000_000);
    expect(shouldReload(s, 1_010_000)).toBe(false);
  });

  it("reloads again for a later deploy", () => {
    const s = memory();
    shouldReload(s, 1_000_000);
    expect(shouldReload(s, 1_000_000 + 10 * 60_000)).toBe(true);
  });

  it("never reloads when storage is refused, since the guard could not hold", () => {
    const refused = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    expect(shouldReload(refused, 1_000_000)).toBe(false);
  });
});
