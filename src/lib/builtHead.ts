/**
 * The product head this page load was served, kept for the loading state.
 *
 * Googlebot's snapshot sometimes lands before the product's data does. The
 * loading state then was the same grey page under "Loading — Milk Me Not" for
 * every product, and in December 2026 Search Console was folding unrelated
 * products together as duplicates. The file already names its product (see
 * routeHeads in vite.config.ts), so the loading state can too.
 */
import { SITE_URL } from "@/lib/staticSeo";
import { productNameFromTitle } from "@/lib/productSeo";

export interface BuiltProduct {
  name: string;
  title: string;
  description: string;
}

let built: { path: string; product: BuiltProduct } | null = null;

/**
 * Reads the head, then removes the canonical: from here <Seo> owns it. Left
 * in, it would sit first in the head and still name the landing page after a
 * Back press — and Counterscale reads the first canonical in preference to
 * the address. So this has to run before React does, and only once.
 */
export const captureBuiltHead = (doc: Document) => {
  built = null;
  const canonical = doc.querySelector('link[rel="canonical"]');
  const url = canonical?.getAttribute("href") ?? "";
  canonical?.remove();
  if (!url.startsWith(`${SITE_URL}/product/`)) return;

  const title = doc.title;
  const name = productNameFromTitle(title);
  const description = doc.querySelector('meta[name="description"]')?.getAttribute("content");
  if (!name || !description) return;

  built = { path: url.slice(SITE_URL.length), product: { name, title, description } };
};

/** Null on any other address, so a click to another product never shows this one's name. */
export const builtProductFor = (path: string): BuiltProduct | null =>
  built?.path === path ? built.product : null;
