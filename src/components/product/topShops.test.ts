import { describe, expect, it } from "vitest";
import { topShops } from "./useProductStory";
import type { MilkTestResult } from "@/types/milk-test";

const row = (shop_name: string | null, shop?: string) => ({ shop_name, shop }) as MilkTestResult;

describe("topShops", () => {
  it("counts shops case-insensitively, most mentioned first", () => {
    expect(topShops([row("Lidl"), row("EDEKA"), row("edeka "), row(null), row(null, "Rewe")])).toEqual([
      { name: "EDEKA", count: 2 },
      { name: "Lidl", count: 1 },
      { name: "Rewe", count: 1 },
    ]);
  });

  it("is empty when no rating names a shop", () => {
    expect(topShops([row(null), row("  ")])).toEqual([]);
  });
});
