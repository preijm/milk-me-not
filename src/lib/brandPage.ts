import { preloadablePage } from "@/lib/preloadablePage";

/** The brand page's code, ready before the first draw. See preloadablePage.ts. */
export const { preload: preloadBrandPage, load: loadBrandPage } = preloadablePage(
  () => import("@/pages/BrandDetail"),
);
