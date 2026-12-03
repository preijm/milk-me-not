import { describe, expect, it } from "vitest";
import type { MilkTestResult } from "@/types/milk-test";
import { topShops } from "./topShops";

const row = (shop: string | null) => ({ shop_name: shop }) as MilkTestResult;

describe("topShops", () => {
  it("names the two shops mentioned most", () => {
    expect(topShops([row("Jumbo"), row("Albert Heijn"), row("Albert Heijn"), row("Lidl"), row("Jumbo"), row("Albert Heijn")])).toEqual([
      "Albert Heijn",
      "Jumbo",
    ]);
  });

  it("counts the same shop typed differently as one shop", () => {
    expect(topShops([row("Albert Heijn"), row(" albert heijn "), row("Jumbo")])).toEqual(["Albert Heijn", "Jumbo"]);
  });

  it("breaks a tie in favour of the newest rating", () => {
    expect(topShops([row("Plus"), row("Lidl")])).toEqual(["Plus", "Lidl"]);
  });

  it("says nothing when no rating names a shop", () => {
    expect(topShops([row(null), row("  ")])).toEqual([]);
  });
});
