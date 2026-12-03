import type { MilkTestResult } from "@/types/milk-test";

/** How a drink preference reads after "Mostly drunk …". */
const DRINK_PHRASE: Record<string, string> = {
  cold: "cold",
  hot: "hot",
  coffee: "in coffee",
  tea: "in tea",
};

export type UsageSummary = {
  /** "cold", "in coffee": the most common way raters drank it. */
  drink: string | null;
  /** The shops it was bought at most often, at most two. */
  shops: string[];
};

/**
 * Most common first; a tie goes to whichever turned up first, and the rows
 * arrive newest first, so to the more recent one.
 */
const byFrequency = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v);
};

/**
 * What a shopper wants beside the name: how people drink it and where they
 * found it. Read from the ratings the page has already loaded.
 */
export const usageSummary = (ratings: MilkTestResult[]): UsageSummary => {
  const drinks = ratings
    .map((r) => r.drink_preference?.trim().toLowerCase())
    .filter((d): d is string => !!d && d in DRINK_PHRASE);

  // Shop names are free text, so "albert heijn" and "Albert Heijn " count as
  // one shop, shown as it was first written.
  const firstSpelling = new Map<string, string>();
  const shopKeys: string[] = [];
  for (const r of ratings) {
    const name = r.shop_name?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!firstSpelling.has(key)) firstSpelling.set(key, name);
    shopKeys.push(key);
  }

  const topDrink = byFrequency(drinks)[0];
  return {
    drink: topDrink ? DRINK_PHRASE[topDrink] : null,
    shops: byFrequency(shopKeys)
      .slice(0, 2)
      .map((k) => firstSpelling.get(k)!),
  };
};
