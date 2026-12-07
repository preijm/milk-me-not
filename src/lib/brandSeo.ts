/**
 * The title and description of a brand page, and one per brand for the build.
 *
 * The same arrangement as `productSeo.ts`. Until December 2026 every
 * `/brand/:slug` was served the bare `index.html` — the home page's title, an
 * `og:url` of the home page, no canonical — and Search Console filed them as
 * "duplicate without user-selected canonical". The build now stamps each head
 * into `brand/<slug>.html`, and `BrandDetail` builds its `<Seo>` from the same
 * function, so file and page say the same thing.
 *
 * Relative imports only, and only of files with no imports beyond each other:
 * the sitemap script loads this in Node, where the `@/` alias does not exist.
 */
import { brandSlug } from "./brandNames";
import { brandState } from "./brandFacts";

export interface BrandSeoFacts {
  brand: string;
  ratings: number;
  average: number | null;
}

export interface BrandSeo {
  title: string;
  description: string;
}

export const brandSeo = ({ brand, ratings, average }: BrandSeoFacts): BrandSeo => {
  const counted = `${ratings} community rating${ratings === 1 ? "" : "s"}`;
  return {
    title: `${brand} — every rating | Milk Me Not`,
    description:
      brandState(brand) === "discontinued"
        ? `${brand} has been discontinued. ${counted} of their plant milks are still on Milk Me Not.`
        : `${counted} of ${brand} plant milks, averaging ${average?.toFixed(1) ?? "—"} on Milk Me Not.`,
  };
};

/** One rating, with the fields a brand head needs, as `get_aggregated_milk_tests` returns it. */
export interface BrandRatingRow {
  brand_name?: string | null;
  rating?: number | null;
  created_at?: string | null;
}

export interface BrandHead extends BrandSeo {
  /** The newest rating's day, for the sitemap's `lastmod`. */
  lastmod?: string;
}

/**
 * A head per brand with at least one scored rating, keyed by slug.
 *
 * Counted the way the page counts: `fetchRatingFacts` drops rows without a
 * number, `findBrandName` takes the first spelling whose slug matches, and
 * `productsForBrand` then takes every row with that spelling, case aside.
 */
export const brandHeads = (rows: BrandRatingRow[] | null): Record<string, BrandHead> => {
  if (!rows) return {};
  const scored = rows.filter(
    (r): r is BrandRatingRow & { rating: number } => typeof r.rating === "number" && !Number.isNaN(r.rating),
  );

  const nameBySlug = new Map<string, string>();
  for (const row of scored) {
    const name = row.brand_name?.trim();
    const slug = brandSlug(name);
    if (name && slug && !nameBySlug.has(slug)) nameBySlug.set(slug, name);
  }

  const bySlug = new Map<string, { sum: number; n: number; newest?: string }>();
  const slugByLower = new Map([...nameBySlug].map(([slug, name]) => [name.toLowerCase(), slug]));
  for (const row of scored) {
    const slug = slugByLower.get((row.brand_name ?? "").trim().toLowerCase());
    if (!slug) continue;
    const acc = bySlug.get(slug) ?? { sum: 0, n: 0 };
    acc.sum += row.rating;
    acc.n += 1;
    const day = row.created_at?.slice(0, 10);
    if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= "2000" && (!acc.newest || day > acc.newest)) {
      acc.newest = day;
    }
    bySlug.set(slug, acc);
  }

  // Sorted by slug so that two builds of the same data produce the same output.
  return Object.fromEntries(
    [...bySlug.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([slug, a]) => {
        const seo = brandSeo({ brand: nameBySlug.get(slug)!, ratings: a.n, average: a.sum / a.n });
        return [slug, a.newest ? { ...seo, lastmod: a.newest } : seo];
      }),
  );
};
