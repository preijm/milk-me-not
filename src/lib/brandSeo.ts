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
 * Relative imports only (type imports aside, which are erased), and only of
 * files that keep to the same rule: the sitemap script loads this in Node,
 * where the `@/` alias does not exist.
 */
import type { RatingFact } from "@/hooks/useRatingFacts";
import { brandView, type BrandView } from "../components/brand/brandView";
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
  product_id?: string | null;
  brand_name?: string | null;
  product_name?: string | null;
  rating?: number | null;
  is_barista?: boolean | null;
  property_names?: string[] | null;
  flavor_names?: string[] | null;
  created_at?: string | null;
}

/** What the brand's file carries for its page: that one brand, never the board. */
export interface BuiltBrand extends BrandView {
  slug: string;
}

export interface BrandHead extends BrandSeo {
  /** The newest rating's day, for the sitemap's `lastmod`. Not written into the file. */
  lastmod?: string;
  data: BuiltBrand;
}

/** The newest real day among these rows; an epoch date means "unknown". */
const newestDay = (rows: BrandRatingRow[]): string | undefined =>
  rows
    .map((r) => r.created_at?.slice(0, 10) ?? "")
    .filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= "2000")
    .sort()
    .pop();

/**
 * A head per brand with at least one scored rating, keyed by slug.
 *
 * Rows without a number are dropped, as `fetchRatingFacts` drops them. From
 * there it is the page's own `brandView`, so the two count and rank alike.
 */
export const brandHeads = (rows: BrandRatingRow[] | null): Record<string, BrandHead> => {
  if (!rows) return {};
  const scored = rows.filter(
    (r): r is BrandRatingRow & { rating: number } => typeof r.rating === "number" && !Number.isNaN(r.rating),
  );
  // Dates and countries stay behind: the page shows neither.
  const facts = scored.map(
    (r): RatingFact => ({
      product_id: r.product_id ?? null,
      brand_name: r.brand_name ?? null,
      product_name: r.product_name ?? null,
      rating: r.rating,
      is_barista: r.is_barista ?? null,
      price_quality_ratio: null,
      property_names: r.property_names ?? null,
      flavor_names: r.flavor_names ?? null,
      created_at: null,
      country_code: null,
    }),
  );

  const heads: Record<string, BrandHead> = {};
  // Sorted by slug so that two builds of the same data produce the same output.
  for (const slug of [...new Set(facts.map((f) => brandSlug(f.brand_name?.trim())))].sort()) {
    const view = slug ? brandView(facts, slug) : null;
    if (!view) continue;
    const name = view.brand.toLowerCase();
    const lastmod = newestDay(scored.filter((r) => (r.brand_name ?? "").trim().toLowerCase() === name));
    heads[slug] = { ...brandSeo(view), ...(lastmod ? { lastmod } : {}), data: { slug, ...view } };
  }
  return heads;
};
