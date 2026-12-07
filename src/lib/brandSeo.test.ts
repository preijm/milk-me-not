import { describe, it, expect } from "vitest";
import { brandHeads, brandSeo, type BrandRatingRow } from "./brandSeo";

const row = (brand_name: string | null, rating: number | null, created_at = "2026-11-02T10:00:00+00:00"): BrandRatingRow => ({
  brand_name,
  rating,
  created_at,
});

describe("brandSeo", () => {
  it("names the brand, the count and the average", () => {
    expect(brandSeo({ brand: "Oatly", ratings: 3, average: 7.25 })).toEqual({
      title: "Oatly — every rating | Milk Me Not",
      description: "3 community ratings of Oatly plant milks, averaging 7.3 on Milk Me Not.",
    });
  });

  it("says so when a brand is discontinued", () => {
    expect(brandSeo({ brand: "Wunda", ratings: 1, average: 6 }).description).toBe(
      "Wunda has been discontinued. 1 community rating of their plant milks are still on Milk Me Not.",
    );
  });
});

describe("brandHeads", () => {
  it("writes nothing when the fetch failed", () => {
    expect(brandHeads(null)).toEqual({});
  });

  it("keys by slug, counts scored ratings only, and keeps the newest day", () => {
    const heads = brandHeads([
      row("Oatly", 8, "2026-10-01T00:00:00Z"),
      row("oatly ", 6, "2026-11-20T00:00:00Z"),
      row("Oatly", null),
      row("Arla Jörd", 5, "1970-01-01T00:00:00Z"),
      row(null, 9),
    ]);
    expect(Object.keys(heads)).toEqual(["arla-jord", "oatly"]);
    expect(heads.oatly).toEqual({
      title: "Oatly — every rating | Milk Me Not",
      description: "2 community ratings of Oatly plant milks, averaging 7.0 on Milk Me Not.",
      lastmod: "2026-11-20",
    });
    // An epoch date is "unknown", not a lastmod.
    expect(heads["arla-jord"].lastmod).toBeUndefined();
  });

  it("counts only the first spelling of a slug, as the page does", () => {
    const heads = brandHeads([row("Oatly", 8), row("Oatly!", 2)]);
    expect(heads.oatly.description).toContain("1 community rating of Oatly");
  });
});
