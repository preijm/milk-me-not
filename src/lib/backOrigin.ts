/**
 * Where a detail page was opened from, carried in the router's `state`.
 *
 * State rather than the query string: it survives a reload and the browser's
 * own Back, and a shared or bookmarked link carries none of it, so a stranger
 * gets the plain default. `back` nests, so product → brand → filtered index
 * keeps every step's filters.
 */
export type BackOrigin = { to: string; label: string; back?: BackOrigin };

/** Only these pages may be returned to. State is editable, so it is checked. */
const ALLOWED = /^\/(brands|results|brand\/[^/?#]+)(\?[^#]*)?$/;
const MAX_DEPTH = 2;

const parse = (value: unknown, depth: number): BackOrigin | null => {
  if (typeof value !== "object" || value === null) return null;
  const { to, label, back } = value as Record<string, unknown>;
  if (typeof to !== "string" || typeof label !== "string" || !label || !ALLOWED.test(to)) return null;
  const parent = depth < MAX_DEPTH ? parse(back, depth + 1) : null;
  return parent ? { to, label, back: parent } : { to, label };
};

export const readBack = (state: unknown): BackOrigin | null =>
  typeof state === "object" && state !== null ? parse((state as { back?: unknown }).back, 1) : null;

/** The `state` for a link leading away from the page at `location`. */
export const backState = (
  location: { pathname: string; search: string; state?: unknown },
  label: string,
): { back: BackOrigin } => {
  const parent = readBack(location.state);
  const here = { to: `${location.pathname}${location.search}`, label };
  return { back: parent ? { ...here, back: parent } : here };
};
