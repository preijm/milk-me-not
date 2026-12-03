import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { HIDDEN_NAME } from "@/components/product/ratingText";
import type { MilkTestResult } from "@/types/milk-test";

/**
 * The newest ratings that came with a photo, for the sign-in page: what the
 * reader is about to join, shown rather than described.
 *
 * The same `get_all_milk_tests` the feed reads, so a visitor sees here exactly
 * what the feed shows them. A row without a name is drawn the feed's way.
 */
export const useRecentPhotoRatings = (count = 3) =>
  useQuery({
    queryKey: ["recent-photo-ratings", count],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_all_milk_tests", { page_limit: 30, page_offset: 0 });
      if (error) throw error;
      return ((data ?? []) as MilkTestResult[])
        .filter((r) => r.picture_path && r.id && r.product_id)
        .slice(0, count)
        .map((r) => (r.username ? r : { ...r, username: HIDDEN_NAME, nameHidden: true }));
    },
    staleTime: 5 * 60 * 1000,
  });
