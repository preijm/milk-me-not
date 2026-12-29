/**
 * A page's code, fetched before React mounts when the file already carries the
 * data. Without this a spinner stands in for the page while its chunk
 * downloads, and then is swapped for it.
 *
 * `lazy` accepts any thenable. One that calls back at once resolves during the
 * first render, so the Suspense fallback is never drawn.
 */
export const preloadablePage = <M>(fetchPage: () => Promise<M>) => {
  let loaded: M | null = null;

  return {
    preload: async () => {
      try {
        loaded = await fetchPage();
      } catch {
        // The route asks again, and its failure is handled where every page's is.
      }
    },
    load: (): Promise<M> => {
      const page = loaded;
      if (!page) return fetchPage();
      return { then: (done: (m: M) => void) => done(page) } as unknown as Promise<M>;
    },
  };
};
