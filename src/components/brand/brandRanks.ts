// Relative, because the sitemap script loads this in Node (see brandView.ts).
import { brandFacts, type BrandOwnerKind } from "../../lib/brandFacts";
import type { BrandSummary } from "./brandSummary";

/** One place on one board: "#3 of 74 brands". Same shape as a product's. */
export type BrandRank = {
  key: string;
  rank: number;
  total: number;
  /** What the board is, after "of 74": "brands", "own-labels", "by number of ratings". */
  noun: string;
  /** The brand index sorted and filtered to the same board. */
  href: string;
};

const KIND_NOUN: Record<BrandOwnerKind, string> = {
  "own-label": "supermarket own-labels",
  group: "brands in larger groups",
  independent: "independent brands",
};

/**
 * Where a brand stands: by score, by how much it is drunk here, and by score
 * among its own kind — an own-label against the other supermarkets rather
 * than against Oatly. Every rated brand takes a place, as on the product
 * page; the card says beside it how many ratings that rests on.
 *
 * Score ties break on rating count, like products, so the better-attested of
 * two 8.0s goes first. Each board links to the brand index sorted the same way.
 */
export const brandRanks = (summaries: BrandSummary[], brand: string): BrandRank[] => {
  const self = summaries.find((s) => s.brand === brand);
  if (!self) return [];

  const place = (board: BrandSummary[], by: (a: BrandSummary, b: BrandSummary) => number) => {
    const sorted = [...board].sort((a, b) => by(a, b) || a.brand.localeCompare(b.brand));
    return { rank: sorted.findIndex((s) => s.brand === brand) + 1, total: sorted.length };
  };
  const byScore = (a: BrandSummary, b: BrandSummary) => b.avg - a.avg || b.n - a.n;
  const byRatings = (a: BrandSummary, b: BrandSummary) => b.n - a.n || b.avg - a.avg;

  const ranks: BrandRank[] = [
    { key: "score", ...place(summaries, byScore), noun: "brands", href: "/brands?sortColumn=score&sortDir=desc" },
    {
      key: "ratings",
      ...place(summaries, byRatings),
      noun: "by number of ratings",
      href: "/brands?sortColumn=ratings&sortDir=desc",
    },
  ];

  const kind = brandFacts(brand)?.owner?.kind;
  if (kind) {
    ranks.push({
      key: `kind:${kind}`,
      ...place(
        summaries.filter((s) => brandFacts(s.brand)?.owner?.kind === kind),
        byScore,
      ),
      noun: KIND_NOUN[kind],
      href: `/brands?kind=${kind}&sortColumn=score&sortDir=desc`,
    });
  }

  // A board of one says nothing ("#1 of 1 independent brands").
  return ranks.filter((r) => r.rank > 0 && r.total > 1);
};
