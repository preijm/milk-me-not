/**
 * The product data the build wrote into the file this page load started from.
 *
 * Googlebot's snapshot sometimes lands before the database answers, and the
 * loading skeleton is the same page for every product: in December 2026 Search
 * Console was folding unrelated products together as duplicates. With the data
 * in the file the first draw is already complete — for a visitor too.
 *
 * It only fills the query cache's first value, marked as old, so the database
 * is still asked at once and a newer rating replaces it.
 */
import type { BuiltProduct } from "@/lib/productSeo";
import { BUILT_PRODUCT_ID } from "@/lib/staticSeo";

let built: BuiltProduct | null = null;

/**
 * Members are left out: their list has names and notes the file does not hold,
 * so it would draw once without them and again with.
 */
const hasStoredSession = () => {
  try {
    return Object.keys(localStorage).some((key) => /^sb-.+-auth-token$/.test(key));
  } catch {
    return false;
  }
};

/** Run once, before React does. */
export const captureBuiltProduct = (doc: Document) => {
  built = null;
  const json = doc.getElementById(BUILT_PRODUCT_ID)?.textContent;
  if (!json || hasStoredSession()) return;
  try {
    built = JSON.parse(json) as BuiltProduct;
  } catch {
    built = null;
  }
};

/** Null for any other product, so a click onwards never shows this one. */
export const builtProductFor = (productId: string | null | undefined): BuiltProduct | null =>
  productId && built?.product.id === productId ? built : null;

export const hasBuiltProduct = () => built !== null;
