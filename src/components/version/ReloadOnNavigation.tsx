import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useIsMutating } from "@tanstack/react-query";
import { useVersion } from "@/contexts/VersionContext";
import { claimReloadFor, clickedPath, isFormPage } from "@/lib/reloadOnNavigation";

/** A navigation this long after the click was not caused by it. */
const CLICK_WINDOW_MS = 1000;

/**
 * Moves a tab that is behind onto the new build when the reader follows a link.
 *
 * It lets the router navigate first and then reloads the address it landed on,
 * so link handlers run as usual and router state (kept in history) survives.
 * Only a link click counts: an app redirect after saving would lose its toast,
 * and reloading on Back would lose the scroll position.
 */
export function ReloadOnNavigation() {
  const { buildIsStale, deployedBuildId } = useVersion();
  const { pathname } = useLocation();
  const type = useNavigationType();
  const saving = useIsMutating() > 0;
  const previous = useRef(pathname);
  const click = useRef<{ path: string; at: number } | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const path = clickedPath(event);
      click.current = path ? { path, at: Date.now() } : null;
    };
    // Capture: the click must be noted before the router acts on it.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useLayoutEffect(() => {
    const from = previous.current;
    if (from === pathname) return;
    previous.current = pathname;

    const last = click.current;
    click.current = null;
    if (!last || last.path !== pathname || Date.now() - last.at > CLICK_WINDOW_MS) return;
    if (type !== "PUSH" || saving || isFormPage(from)) return;
    if (!buildIsStale || !deployedBuildId || !claimReloadFor(deployedBuildId)) return;

    window.location.reload();
  }, [pathname, type, saving, buildIsStale, deployedBuildId]);

  return null;
}
