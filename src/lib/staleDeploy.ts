/**
 * Recovering a tab that was open across a deploy.
 *
 * Every route is a lazily loaded chunk with a hashed file name, and each
 * deploy replaces the old chunks with new ones. A tab opened before the deploy
 * still asks for the old names when the reader moves to a page it has not
 * loaded yet. The edge answers a missing file with the app's own HTML (200,
 * text/html), the import fails, and the reader got the error page — "This
 * page stopped working" on the feed, the morning #419 shipped. A reload
 * fetches the new version and the page works.
 *
 * So the reload happens by itself, once. Vite fires `vite:preloadError` when
 * a dynamic import fails; that is the signal. The guard in session storage
 * stops a loop: if the reload does not help, the second failure falls
 * through to the error page as before, where the reader can see what broke.
 */

/** Set just before reloading; cleared once a page has loaded cleanly. */
export const RELOADED_KEY = "mmn-stale-deploy-reload";

/** How long a reload counts as "the one we just did". */
const WINDOW_MS = 30_000;

/**
 * Whether to reload for this failure. Reloads at most once per 30 seconds in
 * a tab, and never when storage is refused, since then the guard cannot hold.
 */
export function shouldReload(storage: Storage | undefined, now: number): boolean {
  try {
    const s = storage ?? window.sessionStorage;
    const last = Number(s.getItem(RELOADED_KEY)) || 0;
    if (now - last < WINDOW_MS) return false;
    s.setItem(RELOADED_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

export function recoverFromStaleDeploys(): void {
  window.addEventListener("vite:preloadError", (event) => {
    if (!shouldReload(undefined, Date.now())) return;
    // Stop Vite rethrowing, which would put the error page up for the
    // moment before the reload lands.
    event.preventDefault();
    window.location.reload();
  });
}
