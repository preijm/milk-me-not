/**
 * The brand data the build wrote into the file this page load started from.
 *
 * The brand version of `builtProduct.ts`: without it every brand page is the
 * same grey block until the ratings arrive, and a crawler's snapshot can land
 * before they do.
 *
 * It is never put in the query cache. The page reads the whole board under
 * `RATING_FACTS_KEY`, which other pages share, and one brand's ratings there
 * would pass for all of them. Members get it too, unlike a product's: nothing
 * on a brand page depends on who is looking.
 *
 * The entry loads this, so `brandSeo` is imported for its type only; for real
 * it would bring the whole of `brandFacts.ts` along.
 */
import type { BuiltBrand } from "@/lib/brandSeo";
import { BUILT_BRAND_ID } from "@/lib/staticSeo";

let built: BuiltBrand | null = null;

/** Run once, before React does. */
export const captureBuiltBrand = (doc: Document) => {
  built = null;
  const json = doc.getElementById(BUILT_BRAND_ID)?.textContent;
  if (!json) return;
  try {
    built = JSON.parse(json) as BuiltBrand;
  } catch {
    built = null;
  }
};

/** Null for any other brand, so a click onwards never shows this one. */
export const builtBrandFor = (slug: string): BuiltBrand | null => (built?.slug === slug ? built : null);

export const hasBuiltBrand = () => built !== null;
