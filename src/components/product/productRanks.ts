import { matchesPlant, plantBasesIn } from "@/lib/plantBase";
import type { AggregatedResult } from "@/hooks/useAggregatedResults";

/** One place on one board: "#3 of 61 barista milks". */
export type ProductRank = {
  key: string;
  rank: number;
  total: number;
  /** Plural, lower case: "milks", "oat milks", "barista milks". */
  noun: string;
  /** The scoreboard filtered to the same board. */
  href: string;
};

/**
 * Where a product stands: overall, among milks of its plant, among barista
 * milks if it is one, and among milks of its flavour if it has one. These are
 * the numbers someone holding the carton in a shop wants: is it good, and is
 * it the best of its kind.
 *
 * Every rated milk takes a place, with one rating as with fifty. The
 * scoreboard's two-rating rule kept a lone 10.0 off its top spot, but on a
 * product page it only made the totals disagree with the catalogue ("of 123"
 * when 236 milks are rated) and left most cartons with no place at all. The
 * page says beside the score how many ratings it rests on.
 *
 * Boards match the scoreboard's own filters, so each one links to the same
 * list: the plant as `/results?plants=`, barista as `?barista=true`, the
 * flavour as a search.
 */
export const productRanks = (results: AggregatedResult[], productId: string): ProductRank[] => {
  const self = results.find((r) => r.product_id === productId);
  if (!self) return [];

  const place = (board: AggregatedResult[]) => {
    const sorted = [...board].sort((a, b) => b.avg_rating - a.avg_rating || b.count - a.count);
    return { rank: sorted.findIndex((r) => r.product_id === productId) + 1, total: sorted.length };
  };

  const ranks: ProductRank[] = [{ key: "all", ...place(results), noun: "milks", href: "/results" }];

  const base = plantBasesIn(`${self.product_name} ${(self.property_names ?? []).join(" ")}`)[0];
  if (base) {
    ranks.push({
      key: `plant:${base.key}`,
      ...place(results.filter((r) => matchesPlant(base.key, r.product_name, r.property_names))),
      noun: `${base.label.toLowerCase()} milks`,
      href: `/results?plants=${base.key}`,
    });
  }

  if (self.is_barista) {
    ranks.push({
      key: "barista",
      ...place(results.filter((r) => r.is_barista)),
      noun: "barista milks",
      href: "/results?barista=true",
    });
  }

  const flavour = self.flavor_names?.[0];
  if (flavour) {
    ranks.push({
      key: `flavour:${flavour}`,
      ...place(results.filter((r) => r.flavor_names?.includes(flavour))),
      noun: `${flavour.toLowerCase()} milks`,
      href: `/results?search=${encodeURIComponent(flavour)}`,
    });
  }

  // A board of one says nothing ("#1 of 1 pumpkin spice milks").
  return ranks.filter((r) => r.rank > 0 && (r.key === "all" || r.total > 1));
};
