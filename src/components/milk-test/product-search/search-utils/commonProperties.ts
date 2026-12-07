
import { ProductSearchResult } from "./types";
import { addProductsMatchingKeys } from "./propertyKeys";

// Handle common milk properties and special search terms
export async function searchByCommonTerms(
  lowercaseSearchTerm: string,
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  const specialTerms = [
    "oat", "soy", "almond", "coconut", "cashew", "rice", "pea", "hazelnut",
    "organic", "dairy", "lactose", "free", "whole", "skim", "fat",
    "1", "2", "3", "3.5", "4", "0", "semi",
    "percent", "point", "barista", "full"
  ];

  // Check if any special term appears in the search
  const matchedSpecialTerms = specialTerms.filter(term =>
    lowercaseSearchTerm.includes(term)
  );

  if (matchedSpecialTerms.length === 0) return;

  const formattedTerms = matchedSpecialTerms.map(term =>
    term.replace(/\./g, '_point_').replace(/%/g, '_percent')
  );

  // Find products with a property or flavor whose key or name contains a term
  await addProductsMatchingKeys('property_names', formattedTerms, processedIds, combinedResults);
  await addProductsMatchingKeys('flavor_names', formattedTerms, processedIds, combinedResults);
}

// Handle percentage searches with number conversion
export async function searchByPercentage(
  lowercaseSearchTerm: string,
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  // Extract numbers
  const numberMatches = lowercaseSearchTerm.match(/\d+(\.\d+)?/g);
  if (!numberMatches) return;

  const numberWords = {
    '0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four',
    '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine'
  };

  // Property keys spell a percentage out: 3.5% is three_point_five_percent
  const propertyPatterns = numberMatches.map(number => {
    let formattedNumber = '';
    for (const char of number) {
      formattedNumber += char === '.'
        ? '_point_'
        : numberWords[char as keyof typeof numberWords] || char;
    }
    return `${formattedNumber}_percent`;
  });

  await addProductsMatchingKeys('property_names', propertyPatterns, processedIds, combinedResults);
}
