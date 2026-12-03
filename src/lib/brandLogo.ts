/**
 * Brand logos for product rows and cards.
 *
 * Drop a file into `src/assets/brand-logos/` named after the brand and it is
 * picked up automatically — no registry to update. Vite bundles and hashes
 * whatever is in there, so unlike `public/` the files are content-addressed
 * and cache correctly.
 *
 * Brands without a logo fall back to a drawn mark, so a missing file is never
 * a broken image. See the folder's README for naming.
 */

import { LOGO_ALIASES, brandSlug } from "./brandNames";

export { brandSlug };

const MODULES = import.meta.glob<string>("../assets/brand-logos/*.{png,jpg,jpeg,webp,svg,avif}", {
  eager: true,
  query: "?url",
  import: "default",
});

/** slug → bundled URL, built once from whatever is in the folder. */
const LOGOS: Record<string, string> = Object.fromEntries(
  Object.entries(MODULES).map(([path, url]) => {
    const file = path.split("/").pop() ?? "";
    const base = file.replace(/\.[^.]+$/, "");
    return [brandSlug(base), url];
  }),
);

/** The logo URL for a brand, or null when we do not have one. */
export const getBrandLogo = (brandName: string | null | undefined): string | null => {
  const slug = brandSlug(brandName);
  if (!slug) return null;
  return LOGOS[slug] ?? LOGOS[LOGO_ALIASES[slug] ?? ""] ?? null;
};

/**
 * Logos that carry their own background — a coloured panel rather than a mark
 * on transparency. These skip the white ground, which would otherwise put a
 * white ring around a logo that already has its own edge and read as a picture
 * inside a picture.
 *
 * Aspect ratio does not matter here: nothing is cropped, so a wide panel keeps
 * its wordmark and simply sits centred in the tile.
 */
const FULL_BLEED = new Set(["friesche-vlag", "aldi", "edeka", "lidl", "picnic", "jumbo", "kaufland"]);

/** Does this brand's logo bring its own background? */
export const isFullBleedLogo = (brandName: string | null | undefined): boolean => {
  const slug = brandSlug(brandName);
  return FULL_BLEED.has(LOGO_ALIASES[slug] ?? slug);
};
