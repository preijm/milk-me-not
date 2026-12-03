/** Sorting one brand's products. Same column names in the URL as /results. */
import type { BrandProduct } from "./brandSummary";

export type ProductSortColumn = "product_name" | "count" | "avg_rating";
export type ProductSort = { column: ProductSortColumn; direction: "asc" | "desc" };

export const DEFAULT_PRODUCT_SORT: ProductSort = { column: "avg_rating", direction: "desc" };

/** Numbers start high, names start at A, as on the brand index. */
const firstDirection = (column: ProductSortColumn) => (column === "product_name" ? "asc" : "desc");

export const isProductSortColumn = (value: string | null): value is ProductSortColumn =>
  value === "product_name" || value === "count" || value === "avg_rating";

/** A press on a heading: reverse the current column, or start a new one. */
export const nextProductSort = (sort: ProductSort, column: ProductSortColumn): ProductSort => ({
  column,
  direction: sort.column === column ? (sort.direction === "asc" ? "desc" : "asc") : firstDirection(column),
});

export const readProductSort = (params: URLSearchParams): ProductSort => {
  const column = params.get("sortColumn");
  const direction = params.get("sortDir");
  if (!isProductSortColumn(column)) return DEFAULT_PRODUCT_SORT;
  return { column, direction: direction === "asc" || direction === "desc" ? direction : firstDirection(column) };
};

export const productSortQuery = ({ column, direction }: ProductSort): Record<string, string> =>
  column === DEFAULT_PRODUCT_SORT.column && direction === DEFAULT_PRODUCT_SORT.direction
    ? {}
    : { sortColumn: column, sortDir: direction };

const compare = (a: BrandProduct, b: BrandProduct, column: ProductSortColumn) => {
  if (column === "count") return a.n - b.n || a.avg - b.avg;
  if (column === "avg_rating") return a.avg - b.avg || a.n - b.n;
  return a.product.localeCompare(b.product);
};

export const sortProducts = (rows: BrandProduct[], { column, direction }: ProductSort): BrandProduct[] =>
  [...rows].sort((a, b) => {
    const by = compare(a, b, column);
    return (direction === "asc" ? by : -by) || a.product.localeCompare(b.product) || b.avg - a.avg;
  });
