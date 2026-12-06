import { describe, expect, it } from "vitest";
import { topCountries, topShops } from "./useProductStory";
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

const rated = (country_code: string | null, shop_country_code?: string | null) =>
  ({ country_code, shop_country_code }) as MilkTestResult;

describe("topCountries", () => {
  it("counts each rating's own country first, then the shop's, most ratings first", () => {
    expect(topCountries([rated("nl"), rated("DE"), rated("de", "NL"), rated(null, "AT"), rated(null)])).toEqual([
      { code: "DE", name: "Germany", count: 2 },
      { code: "AT", name: "Austria", count: 1 },
      { code: "NL", name: "Netherlands", count: 1 },
    ]);
  });

  it("is empty when no rating carries a country", () => {
    expect(topCountries([rated(null), rated(null, null)])).toEqual([]);
  });
});
