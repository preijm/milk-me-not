import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { builtProductFor } from "@/lib/builtProduct";
import { MilkTestResult } from "@/types/milk-test";
import { SortConfig } from "./useAggregatedResults";

export type { SortConfig };

const SORTABLE = new Set([
  "created_at",
  "username",
  "rating",
  "drink_preference",
  "price_quality_ratio",
  "shop_name",
  "notes",
  "picture_path",
]);

const sortTests = (tests: MilkTestResult[], { column, direction }: SortConfig) => {
  const key = (SORTABLE.has(column) ? column : "created_at") as keyof MilkTestResult;
  const dir = SORTABLE.has(column) ? direction : "desc";
  return [...tests].sort((a, b) => {
    const av = key === "created_at" ? new Date(a.created_at || 0).getTime() : a[key];
    const bv = key === "created_at" ? new Date(b.created_at || 0).getTime() : b[key];
    if (av == null && bv == null) return 0;
    if (av == null) return dir === "asc" ? -1 : 1;
    if (bv == null) return dir === "asc" ? 1 : -1;
    if (av < bv) return dir === "asc" ? -1 : 1;
    if (av > bv) return dir === "asc" ? 1 : -1;
    return 0;
  });
};

/**
 * Every rating of one product, for anyone who opens its page.
 *
 * One call for signed-in and signed-out readers alike: the same
 * `get_all_milk_tests` the feed uses. That function withholds `user_id` and
 * `username` from a signed-out caller at the source (see
 * `20261203130000_withhold_names_from_signed_out_callers.sql`) and returns the
 * score, note, photo, shop and drink to everyone, which is what the feed has
 * shown visitors all along.
 *
 * Signed-out readers used to get a second path here: the anonymised
 * aggregate, with note, shop and photo blanked on top, so the product page hid
 * from a visitor exactly what the feed showed them. `nameHidden` marks those
 * rows the way the feed does, so a card can draw a blurred byline rather than
 * a name it does not have.
 */
export const useProductTests = (productId: string | null, sortConfig: SortConfig) => {
  // Keyed on the reader, so signing in on the page refetches with names.
  const { user } = useAuth();
  const signedIn = !!user;

  return useQuery({
    queryKey: ["milk-tests-details", productId, sortConfig, signedIn],
    queryFn: async () => {
      if (!productId) return [];

      const { data, error } = await supabase.rpc("get_all_milk_tests", {
        page_limit: 200,
        page_offset: 0,
        filter_product_id: productId,
      });
      if (error) throw error;

      const rows = (data || []).map((item) => ({
        ...item,
        brand_name: item.brand_name || "Unknown Brand",
        product_name: item.product_name || "Unknown Product",
        ...(signedIn ? {} : { username: null, user_id: null, nameHidden: true }),
      })) as MilkTestResult[];

      return sortTests(rows, sortConfig);
    },
    enabled: !!productId,
    // Scores and price calls from the built page, so the verdict draws at
    // once. They have no ids, notes or photos; the tiles wait for the real
    // rows, which this still asks for at once.
    initialData: () => builtProductFor(productId)?.ratings as MilkTestResult[] | undefined,
    initialDataUpdatedAt: 0,
  });
};
