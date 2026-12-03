import type { Tables } from "@/integrations/supabase/types";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { builtProductFor } from "@/lib/builtProduct";

type ProductRow = Tables<"product_search_view">;

export const useProductDetails = (productId: string | undefined) => {
  return useQuery({
    queryKey: ['product-details', productId],
    queryFn: async () => {
      if (!productId) return null;
      
      console.log("Fetching product details for ID:", productId);
      
      // Fetch product details with related data
      const { data: product, error } = await supabase
        .from('product_search_view')
        .select('*')
        .eq('id', productId)
        .maybeSingle();
      
      if (error) {
        console.error('Error fetching product details:', error);
        throw error;
      }
      
      if (!product) {
        console.log('Product not found');
        return null;
      }
      
      console.log("Product details fetched:", product);
      return product;
    },
    enabled: !!productId,
    // The row as the build saw it. Dated 0, so the query above still runs.
    initialData: () => builtProductFor(productId)?.product as ProductRow | undefined,
    initialDataUpdatedAt: 0,
  });
};