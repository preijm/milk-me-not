import { preloadablePage } from "@/lib/preloadablePage";

/** The product page's code, ready before the first draw. See preloadablePage.ts. */
export const { preload: preloadProductPage, load: loadProductPage } = preloadablePage(
  () => import("@/pages/ProductDetails"),
);
