import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type LeaderboardEntry = {
  productId: string;
  brand: string;
  product: string;
  score: number;
  ratings: number;
  base: string;
};

/** One month on the growth chart: how many products had been rated by its end. */
export type GrowthPoint = { month: string; total: number };

export type HomeStory = {
  totalRatings: number;
  brands: number;
  products: number;
  ratingsThisWeek: number;
  leaderboard: LeaderboardEntry[];
  /** How many products carry at least one rating in each base. */
  baseCounts: Record<string, number>;
  /**
   * Products on the shelf at the end of each month, from the month of the first
   * rating to the current one. A product joins in the month of its first rating.
   */
  growth: GrowthPoint[];
};

const monthKey = (iso: string) => iso.slice(0, 7);

/** Running total of products by the month each was first rated, gaps filled. */
export const buildGrowth = (firstSeen: Iterable<string>, now = new Date()): GrowthPoint[] => {
  const perMonth = new Map<string, number>();
  for (const iso of firstSeen) perMonth.set(monthKey(iso), (perMonth.get(monthKey(iso)) ?? 0) + 1);
  if (perMonth.size === 0) return [];

  const first = [...perMonth.keys()].sort()[0];
  let year = Number(first.slice(0, 4));
  let month = Number(first.slice(5, 7));
  const end = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  const points: GrowthPoint[] = [];
  let total = 0;
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > end && points.length > 0) break;
    total += perMonth.get(key) ?? 0;
    points.push({ month: key, total });
    if (key >= end) break;
    month += 1;
    if (month === 13) {
      month = 1;
      year += 1;
    }
  }
  return points;
};

const BASE_WORDS = ["oat", "almond", "soy", "coconut", "rice", "hazelnut", "pea", "cashew"];

/** Infer the plant base from the product/brand name — the catalogue has no base column. */
const inferBase = (productName: string, properties: string[] | null | undefined): string => {
  const haystack = `${productName} ${(properties ?? []).join(" ")}`.toLowerCase();
  const hit = BASE_WORDS.find((w) => haystack.includes(w));
  if (hit === "soy" || haystack.includes("soya")) return "soy";
  return hit ?? "blend";
};

/**
 * Everything the homepage needs in one round trip: the headline counts and the
 * real leaderboard. The homepage sells the community, so the numbers on it have
 * to be the community's actual numbers.
 *
 * The counts are folded out of the same rating rows the scoreboard reads.
 * They used to come from `get_public_stats`, which counts table rows, so Home
 * said 376 ratings and 235 products while the scoreboard counted 366 and 234
 * from what it could actually show. One source, one set of numbers.
 */
export const useStoryHome = () =>
  useQuery<HomeStory>({
    queryKey: ["story-home"],
    queryFn: async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const [recentResult, aggregatedResult] = await Promise.all([
        supabase
          .from("milk_tests")
          .select("id", { count: "exact", head: true })
          .gte("created_at", sevenDaysAgo.toISOString()),
        supabase.rpc("get_aggregated_milk_tests"),
      ]);

      const brandNames = new Set<string>();
      let totalRatings = 0;
      // Earliest rating per product: when it first went on the shelf.
      const firstSeen = new Map<string, string>();

      // Aggregate the raw ratings into a per-product average, same shape the
      // results page uses, then keep the well-supported top of the table.
      const byProduct = new Map<
        string,
        { brand: string; product: string; total: number; count: number; properties: string[] }
      >();

      (aggregatedResult.data ?? []).forEach((row) => {
        // The same two tests the scoreboard applies to a row.
        if (!row.product_id || typeof row.rating !== "number" || Number.isNaN(row.rating)) return;
        totalRatings += 1;
        const seen = firstSeen.get(row.product_id);
        if (row.created_at && (!seen || row.created_at < seen)) firstSeen.set(row.product_id, row.created_at);
        if (row.brand_name) brandNames.add(row.brand_name);
        const entry = byProduct.get(row.product_id) ?? {
          brand: row.brand_name || "Unknown brand",
          product: row.product_name || "Unknown product",
          total: 0,
          count: 0,
          properties: row.property_names ?? [],
        };
        entry.total += row.rating;
        entry.count += 1;
        byProduct.set(row.product_id, entry);
      });

      const scored: LeaderboardEntry[] = Array.from(byProduct.entries())
        .filter(([, v]) => v.count > 0)
        .map(([productId, v]) => ({
          productId,
          brand: v.brand,
          product: v.product,
          score: v.total / v.count,
          ratings: v.count,
          base: inferBase(`${v.brand} ${v.product}`, v.properties),
        }));

      const baseCounts: Record<string, number> = {};
      scored.forEach((entry) => {
        baseCounts[entry.base] = (baseCounts[entry.base] ?? 0) + 1;
      });

      // The scoreboard's order: best score first, a tie to the product more
      // people rated. Every rated product counts, as on the board.
      const leaderboard = [...scored].sort((a, b) => b.score - a.score || b.ratings - a.ratings).slice(0, 6);

      return {
        totalRatings,
        brands: brandNames.size,
        products: byProduct.size,
        ratingsThisWeek: recentResult.count ?? 0,
        leaderboard,
        baseCounts,
        growth: buildGrowth(firstSeen.values()),
      };
    },
    staleTime: 5 * 60 * 1000,
  });
