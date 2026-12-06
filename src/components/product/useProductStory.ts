/**
 * Everything the public product page needs, derived from real rows.
 *
 * `useProductTests` does the honest thing at the data layer: every reader gets
 * the same ratings the feed shows, and a signed-out one gets them without
 * names. This hook just shapes them into what the page draws — the average,
 * its named tier and the most common price call — so nothing on the page is
 * invented.
 */
import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useProductDetails } from "@/hooks/useProductDetails";
import { useProductTests } from "@/hooks/useProductTests";
import { useProductTestCount } from "@/hooks/useProductTestCount";
import { getPriceQuality, getTier, type ScoreTier, type PriceQualityTier } from "@/components/story";
import type { MilkTestResult } from "@/types/milk-test";
import { countryName } from "./ratingText";

export type PriceQualityBin = PriceQualityTier & { count: number };

export type ShopCount = { name: string; count: number };

/**
 * The shops raters bought this carton at, most mentioned first (ties by name).
 * Names are matched without regard to case or surrounding spaces, so "Edeka"
 * and "EDEKA " are one shop; the spelling shown is the first one met. Rows
 * arrive newest first, so that is the latest rater's spelling.
 */
export const topShops = (rows: MilkTestResult[]): ShopCount[] => {
  const byKey = new Map<string, ShopCount>();
  rows.forEach((r) => {
    const name = r.shop_name?.trim() || r.shop?.trim();
    if (!name) return;
    const key = name.toLowerCase();
    const hit = byKey.get(key);
    if (hit) hit.count += 1;
    else byKey.set(key, { name, count: 1 });
  });
  return Array.from(byKey.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export type CountryCount = { code: string; name: string; count: number };

/**
 * The countries this carton was rated in, most ratings first (ties by name).
 * A rating's own country comes first and the shop's second, the same order
 * the rating's dialog uses. It is where a rater drank it, not a list of
 * markets: a handful of ratings cannot say where it is not sold.
 */
export const topCountries = (rows: MilkTestResult[]): CountryCount[] => {
  const byCode = new Map<string, CountryCount>();
  rows.forEach((r) => {
    const code = (r.country_code ?? r.shop_country_code)?.trim().toUpperCase();
    if (!code) return;
    const hit = byCode.get(code);
    if (hit) hit.count += 1;
    else byCode.set(code, { code, name: countryName(code) ?? code, count: 1 });
  });
  return Array.from(byCode.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export type ProductStory = {
  productId: string;
  brandName: string;
  productName: string;
  isBarista: boolean;
  properties: string[];
  flavors: string[];
  count: number;
  avgScore: number | null;
  tier: ScoreTier;
  topPriceQuality: PriceQualityBin | null;
  /** Where raters bought it, most often first. */
  shops: ShopCount[];
  /** Where raters drank it, most often first. */
  countries: CountryCount[];
  ratings: MilkTestResult[];
  notes: MilkTestResult[];
  isAuthed: boolean;
};

const DEFAULT_SORT = { column: "created_at", direction: "desc" as const };

/**
 * `getPriceQuality`'s alias table only recognises a handful of English
 * phrasings. The database's actual enum (`good_deal`, `not_worth_it`,
 * `waste_of_money`, …) doesn't fully overlap with it, so real rows would
 * silently map to nothing. Translate the known raw values into words the
 * shared alias table already understands rather than editing that shared
 * file.
 */
const RAW_PRICE_QUALITY_HINTS: Record<string, string> = {
  waste_of_money: "overpriced",
  not_worth_it: "pricey",
  fair_price: "fair price",
  good_deal: "good value",
  great_value: "great value",
};

export const resolvePriceQuality = (raw: string | null | undefined) => {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return getPriceQuality(RAW_PRICE_QUALITY_HINTS[key] ?? raw);
};

export const useProductStory = (productId: string | undefined) => {
  const { user } = useAuth();
  const { data: product, isLoading: isLoadingProduct, isError } = useProductDetails(productId);
  const { data: rows = [], isLoading: isLoadingRows } = useProductTests(productId ?? null, DEFAULT_SORT);
  const { data: realCount } = useProductTestCount(productId);

  const story = useMemo<ProductStory | null>(() => {
    if (!product) return null;

    const scored = rows.filter((r): r is MilkTestResult & { rating: number } => typeof r.rating === "number");
    const avgScore = scored.length ? scored.reduce((sum, r) => sum + r.rating, 0) / scored.length : null;

    const pqCounts = new Map<string, number>();
    rows.forEach((r) => {
      const tier = resolvePriceQuality(r.price_quality_ratio);
      if (!tier) return;
      pqCounts.set(tier.key, (pqCounts.get(tier.key) ?? 0) + 1);
    });
    const priceQuality: PriceQualityBin[] = Array.from(pqCounts.entries())
      .map(([key, count]) => {
        const tier = getPriceQuality(key);
        return tier ? { ...tier, count } : null;
      })
      .filter((b): b is PriceQualityBin => !!b)
      .sort((a, b) => b.count - a.count);
    const topPriceQuality = priceQuality[0] ?? null;

    const notes = rows.filter((r) => !!r.notes && r.notes.trim().length > 0);

    return {
      productId: product.id ?? productId ?? "",
      brandName: product.brand_name || "Unknown brand",
      productName: product.product_name || "Unknown product",
      isBarista: !!product.is_barista,
      properties: product.property_names ?? [],
      flavors: product.flavor_names ?? [],
      count: realCount ?? scored.length,
      avgScore,
      tier: getTier(avgScore),
      topPriceQuality,
      shops: topShops(rows),
      countries: topCountries(rows),
      ratings: rows,
      notes,
      isAuthed: !!user,
    };
  }, [product, rows, realCount, user, productId]);

  return {
    story,
    isLoading: isLoadingProduct || isLoadingRows,
    notFound: !isLoadingProduct && !isError && !product,
  };
};
