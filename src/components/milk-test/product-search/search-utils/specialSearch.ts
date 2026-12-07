
import { supabase } from "@/integrations/supabase/client";
import { ProductSearchResult } from "./types";
import { mapToProductSearchResult } from "./basicSearch";
import { addProductsMatchingKeys } from "./propertyKeys";

// Search for products with specific properties
export async function performPropertySearch(
  lowercaseSearchTerm: string,
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  try {
    await addProductsMatchingKeys('property_names', [lowercaseSearchTerm], processedIds, combinedResults);
  } catch (error) {
    // Log error but don't throw to allow search to continue with other methods
    console.error('Property search error:', error);
  }
}

// Barista-specific search
export async function performBaristaSearch(
  lowercaseSearchTerm: string,
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  try {
    const { data: baristaResults, error: baristaError } = await supabase
      .from('product_search_view')
      .select('*')
      .eq('is_barista', true)
      .limit(20);

    if (baristaError) {
      console.error('Barista search error:', baristaError);
      return; // Return instead of throwing
    }

    if (baristaResults) {
      for (const item of baristaResults) {
        if (!processedIds.has(item.id)) {
          processedIds.add(item.id);
          combinedResults.push(mapToProductSearchResult(item));
        }
      }
    }
  } catch (error) {
    console.error('Error in barista search:', error);
  }
}

// Search for products with specific flavors
export async function performFlavorSearch(
  lowercaseSearchTerm: string,
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  try {
    await addProductsMatchingKeys('flavor_names', [lowercaseSearchTerm], processedIds, combinedResults);
  } catch (error) {
    console.error('Flavor search error:', error);
  }
}
