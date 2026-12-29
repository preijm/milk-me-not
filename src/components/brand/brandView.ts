/**
 * Everything a brand page draws from the ratings.
 *
 * The page works it out from the live board, and the build works it out once
 * per brand for `brand/<slug>.html`. One function for both, so the page does
 * not shift when the live ratings replace what the file carried.
 *
 * Relative imports only (type imports aside, which are erased): the sitemap
 * script loads this in Node, where the `@/` alias does not exist.
 */
import type { RatingFact } from "@/hooks/useRatingFacts";
import { brandSlug } from "../../lib/brandNames";
import { brandRanks, type BrandRank } from "./brandRanks";
import { brandSummaries, findBrandName, productsForBrand, type BrandProduct } from "./brandSummary";

export type BrandView = {
  /** The board's spelling. */
  brand: string;
  ratings: number;
  average: number;
  /** Best first. */
  products: BrandProduct[];
  /** Places on the whole board, which is why the build works them out. */
  ranks: BrandRank[];
};

/** Null when nothing on the board matches the slug. */
export const brandView = (facts: RatingFact[], slug: string): BrandView | null => {
  const brand = findBrandName(facts, slug, brandSlug);
  if (!brand) return null;
  const products = productsForBrand(facts, brand);
  const ratings = products.reduce((sum, p) => sum + p.n, 0);
  return {
    brand,
    ratings,
    average: products.reduce((sum, p) => sum + p.avg * p.n, 0) / ratings,
    products,
    ranks: brandRanks(brandSummaries(facts), brand),
  };
};
