import { describe, expect, it } from "vitest";
import type { BrandProduct } from "./brandSummary";
import {
  DEFAULT_PRODUCT_SORT,
  nextProductSort,
  productSortQuery,
  readProductSort,
  sortProducts,
  type ProductSort,
} from "./brandProductSort";

const row = (product: string, n: number, avg: number): BrandProduct => ({
  productId: product,
  product,
  n,
  avg,
  isBarista: false,
  properties: [],
  flavors: [],
});
const ROWS = [row("Soya", 3, 8), row("Almond", 1, 9), row("Oat", 7, 6)];
const names = (sort: ProductSort) => sortProducts(ROWS, sort).map((r) => r.product);

describe("sorting a brand's products", () => {
  it("orders by each column, both ways", () => {
    expect(names(DEFAULT_PRODUCT_SORT)).toEqual(["Almond", "Soya", "Oat"]);
    expect(names({ column: "count", direction: "desc" })).toEqual(["Oat", "Soya", "Almond"]);
    expect(names({ column: "product_name", direction: "asc" })).toEqual(["Almond", "Oat", "Soya"]);
    expect(names({ column: "product_name", direction: "desc" })).toEqual(["Soya", "Oat", "Almond"]);
  });

  it("reverses on a second press and starts a new column naturally", () => {
    expect(nextProductSort(DEFAULT_PRODUCT_SORT, "avg_rating").direction).toBe("asc");
    expect(nextProductSort(DEFAULT_PRODUCT_SORT, "product_name").direction).toBe("asc");
  });

  it("round-trips the URL and ignores nonsense", () => {
    const sort: ProductSort = { column: "count", direction: "asc" };
    expect(readProductSort(new URLSearchParams(productSortQuery(sort)))).toEqual(sort);
    expect(productSortQuery(DEFAULT_PRODUCT_SORT)).toEqual({});
    expect(readProductSort(new URLSearchParams("sortColumn=bogus"))).toEqual(DEFAULT_PRODUCT_SORT);
  });
});
