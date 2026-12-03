import type { MilkTestResult } from "@/types/milk-test";

/**
 * The shops a milk was bought at most often, at most two.
 *
 * Shop names are free text, so "albert heijn" and "Albert Heijn " count as one
 * shop, shown as it was first written. A tie goes to the shop that turned up
 * first, and the rows arrive newest first, so to the more recent one.
 */
export const topShops = (ratings: MilkTestResult[], limit = 2): string[] => {
  const firstSpelling = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const r of ratings) {
    const name = r.shop_name?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!firstSpelling.has(key)) firstSpelling.set(key, name);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => firstSpelling.get(key)!);
};
