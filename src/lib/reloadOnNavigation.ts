/** The last deployed build this tab reloaded for. */
export const RELOADED_FOR_KEY = "mmn-reloaded-for-build";

/**
 * Pages where leaving may still have something being saved. A full load would
 * cut that off, so the update waits for the next page change.
 */
const FORM_PAGES = ["/add", "/add-product", "/account", "/auth", "/reset-password"];

export const isFormPage = (path: string): boolean => FORM_PAGES.includes(path);

/** Path of the same-tab, same-site link being clicked, if it is one. */
export function clickedPath(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link?.href || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  return link.origin === window.location.origin ? link.pathname : null;
}

/**
 * Whether to reload for this build: once per build per tab, and never when
 * storage is refused, since then nothing would stop a reload on every click.
 */
export function claimReloadFor(buildId: string): boolean {
  try {
    if (window.sessionStorage.getItem(RELOADED_FOR_KEY) === buildId) return false;
    window.sessionStorage.setItem(RELOADED_FOR_KEY, buildId);
    return true;
  } catch {
    return false;
  }
}
