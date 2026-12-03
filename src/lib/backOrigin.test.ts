import { describe, expect, it } from "vitest";
import { backState, readBack } from "./backOrigin";

describe("the way back from a detail page", () => {
  it("keeps the filters of the list, and the list behind that", () => {
    const brand = backState({ pathname: "/brands", search: "?kind=group" }, "All brands");
    const product = backState({ pathname: "/brand/alpro", search: "?sortColumn=count", state: brand }, "Alpro");
    expect(readBack(product)).toEqual({
      to: "/brand/alpro?sortColumn=count",
      label: "Alpro",
      back: { to: "/brands?kind=group", label: "All brands" },
    });
  });

  it("is absent on a direct link", () => {
    expect(readBack(null)).toBeNull();
    expect(readBack({ mode: "signup" })).toBeNull();
  });

  it.each(["https://evil.example", "//evil.example", "/auth", "/brand/a/b", 7])("refuses %s", (to) => {
    expect(readBack({ back: { to, label: "x" } })).toBeNull();
  });
});
