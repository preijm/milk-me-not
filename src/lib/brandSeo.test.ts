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
    expect(heads.oatly).toMatchObject({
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

  it("carries one brand's products, and its places on the whole board", () => {
    const heads = brandHeads([
      { ...row("Oatly", 8), product_id: "o1", product_name: "Oat", is_barista: true, property_names: ["Organic"] },
      { ...row("Oatly", 6), product_id: "o1", product_name: "Oat", is_barista: true, property_names: ["Organic"] },
      { ...row("Oatly", 9), product_id: "o2", product_name: "Soya", flavor_names: ["Vanilla"] },
      { ...row("Harvest Moon", 9), product_id: "h1", product_name: "Rice" },
    ]);
    expect(heads.oatly.data).toMatchObject({
      slug: "oatly",
      brand: "Oatly",
      ratings: 3,
      average: 23 / 3,
      products: [
        { productId: "o2", product: "Soya", n: 1, avg: 9, isBarista: false, properties: [], flavors: ["Vanilla"] },
        { productId: "o1", product: "Oat", n: 2, avg: 7, isBarista: true, properties: ["Organic"], flavors: [] },
      ],
    });
    const places = heads.oatly.data.ranks.map((r) => [r.key, r.rank, r.total]);
    expect(places).toContainEqual(["score", 2, 2]);
    expect(places).toContainEqual(["ratings", 1, 2]);
    expect(JSON.stringify(heads.oatly.data)).not.toContain("Harvest Moon");
  });

  it("leaves dates, countries and raters out of the page's data", () => {
    const rated = { ...row("Oatly", 8), product_id: "o1", country_code: "NL", username: "someone", user_id: "u1" };
    const { data } = brandHeads([rated]).oatly;
    expect(Object.keys(data).sort()).toEqual(["average", "brand", "products", "ranks", "ratings", "slug"]);
    expect(Object.keys(data.products[0]).sort()).toEqual(
      ["avg", "flavors", "isBarista", "n", "product", "productId", "properties"],
    );
    expect(JSON.stringify(data)).not.toMatch(/2026|"NL"|someone|u1/);
  });
});
