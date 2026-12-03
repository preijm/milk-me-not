/**
 * The product page's code, fetched before React mounts when the file already
 * carries the data. Without this a spinner stands in for the page while its
 * chunk downloads, and then is swapped for it.
 *
 * `lazy` accepts any thenable. One that calls back at once resolves during the
 * first render, so the Suspense fallback is never drawn.
 */
type PageModule = typeof import("@/pages/ProductDetails");

let loaded: PageModule | null = null;

export const preloadProductPage = async () => {
  try {
    loaded = await import("@/pages/ProductDetails");
  } catch {
    // The route asks again, and its failure is handled where every page's is.
  }
};

export const loadProductPage = (): Promise<PageModule> => {
  const page = loaded;
  if (!page) return import("@/pages/ProductDetails");
  return { then: (done: (m: PageModule) => void) => done(page) } as unknown as Promise<PageModule>;
};
