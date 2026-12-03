import { describe, expect, it } from "vitest";
import { productRanks } from "./productRanks";
import type { AggregatedResult } from "@/hooks/useAggregatedResults";

const milk = (id: string, avg: number, over: Partial<AggregatedResult> = {}): AggregatedResult => ({
  brand_id: "",
  brand_name: "Brand",
  product_id: id,
  product_name: "Oat",
  is_barista: false,
  flavor_names: [],
  property_names: [],
  avg_rating: avg,
  count: 3,
  most_recent_date: "2026-11-01T00:00:00Z",
  ...over,
});

const board = [
  milk("oat-best", 9.6),
  milk("soy", 9.4, { product_name: "Soya" }),
  milk("me", 9.0, { product_name: "Oat Barista", is_barista: true, flavor_names: ["Vanilla"] }),
  milk("oat-van", 8.0, { flavor_names: ["Vanilla"] }),
  milk("almond-barista", 9.5, { product_name: "Almond", is_barista: true }),
  milk("one-rating", 10, { product_name: "Rice", count: 1 }),
];

const byKey = (id: string) => Object.fromEntries(productRanks(board, id).map((r) => [r.key, r]));

describe("productRanks", () => {
  it("places the product overall, in its plant, as a barista milk and in its flavour", () => {
    const r = byKey("me");
    expect(r.all).toMatchObject({ rank: 5, total: 6, noun: "milks" });
    expect(r["plant:oat"]).toMatchObject({ rank: 2, total: 3, noun: "oat milks", href: "/results?plants=oat" });
    expect(r.barista).toMatchObject({ rank: 2, total: 2, href: "/results?barista=true" });
    expect(r["flavour:Vanilla"]).toMatchObject({ rank: 1, total: 2, noun: "vanilla milks" });
  });

  it("counts every rated milk, including one with a single rating", () => {
    expect(byKey("one-rating").all).toMatchObject({ rank: 1, total: 6 });
  });

  it("leaves out a board with only this product on it", () => {
    expect(byKey("one-rating")["plant:rice"]).toBeUndefined();
  });

  it("has nothing to say about a product that is not on the board", () => {
    expect(productRanks(board, "unknown")).toEqual([]);
  });
});
