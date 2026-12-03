/**
 * Whether to offer a phone visitor to install milkmenot.com as an app, and how.
 *
 * Two very different mechanisms hide behind one banner:
 *
 * - **Android (Chrome and friends)** fires `beforeinstallprompt` once the site
 *   meets its install criteria (manifest + a service worker with a real fetch
 *   handler — see `public/sw.js`). The event itself is the proof that an
 *   install is possible, so the banner waits for it rather than guessing from
 *   the user agent.
 * - **iPhone and iPad Safari** has no install API at all. All we can do is tell
 *   people where Safari keeps it: Share, then Add to Home Screen. Chrome and
 *   Firefox on iOS word their share sheets differently, so the hint is shown to
 *   Safari only rather than pointing at a button that is not there.
 *
 * Kept as pure functions so the whole decision is unit-testable without a
 * browser; `useInstallPrompt` gathers the inputs.
 */

export type InstallMode = "android" | "ios" | null;

export interface InstallEnv {
  userAgent: string;
  maxTouchPoints: number;
  /** Already running as an installed app. */
  standalone: boolean;
  /** The update banner is up; one strip at a time. */
  updateShowing: boolean;
  dismissed: boolean;
  /** This is the visitor's first session on the site. */
  firstVisit: boolean;
  /** Chrome has handed over its deferred `beforeinstallprompt` event. */
  hasDeferredPrompt: boolean;
}

/** Permanent: one "no" is enough. */
export const DISMISS_KEY = "mmn-install-dismissed";

export function isIosSafari(userAgent: string, maxTouchPoints: number): boolean {
  const iPhoneOrIPad = /iPhone|iPad|iPod/.test(userAgent);
  // iPadOS Safari requests the desktop site and says "Macintosh"; a real Mac
  // has no touch screen.
  const iPadAsMac = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  if (!iPhoneOrIPad && !iPadAsMac) return false;
  // Every iOS browser is WebKit and says "Safari"; the others add their own token.
  return /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(userAgent);
}

export function installMode(env: InstallEnv): InstallMode {
  if (env.standalone || env.updateShowing || env.dismissed) return null;
  // Not on a first visit. Someone who has never seen the site is being asked
  // to install it before they know what it is, and on a phone the strip took
  // the top of every page they opened. Coming back is the sign of interest.
  if (env.firstVisit) return null;
  if (isIosSafari(env.userAgent, env.maxTouchPoints)) return "ios";
  // Desktop Chrome fires the event too; this is a phone feature.
  if (env.hasDeferredPrompt && /Android/i.test(env.userAgent)) return "android";
  return null;
}

/** How many separate sessions this browser has opened the site in. */
export const VISITS_KEY = "mmn-visits";
/** Marks the current tab session as already counted. */
export const SESSION_KEY = "mmn-visit-counted";

/**
 * Counts this session once and says whether it is the first.
 *
 * A session is a tab's lifetime (`sessionStorage`), so reloading or moving
 * between pages does not turn a first visit into a second. When storage is
 * refused the answer is "first visit": never offering the install is a smaller
 * harm than offering it to a stranger on every page.
 */
export function isFirstVisit(local?: Storage, session?: Storage): boolean {
  try {
    const l = local ?? window.localStorage;
    const s = session ?? window.sessionStorage;
    let visits = Number(l.getItem(VISITS_KEY)) || 0;
    if (s.getItem(SESSION_KEY) !== "1") {
      visits += 1;
      l.setItem(VISITS_KEY, String(visits));
      s.setItem(SESSION_KEY, "1");
    }
    return visits <= 1;
  } catch {
    return true;
  }
}

// `storage` is resolved inside the try, never as a parameter default: with site
// data blocked, merely reading `window.localStorage` throws, and a default
// would throw before the try ever ran -- taking the whole page down on mount.
export function isDismissed(storage?: Storage): boolean {
  try {
    return (storage ?? window.localStorage).getItem(DISMISS_KEY) === "1";
  } catch {
    // Private mode can refuse storage outright. Showing the banner again is
    // a far smaller harm than crashing the page over it.
    return false;
  }
}

export function rememberDismissal(storage?: Storage): void {
  try {
    (storage ?? window.localStorage).setItem(DISMISS_KEY, "1");
  } catch {
    // Nothing to do: the banner still hides for this page view.
  }
}
