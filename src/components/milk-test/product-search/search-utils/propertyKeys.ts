import { supabase } from "@/integrations/supabase/client";
import { ProductSearchResult } from "./types";
import { mapToProductSearchResult } from "./basicSearch";

/**
 * `product_search_view.property_names` and `flavor_names` are `text[]` columns
 * holding the *keys* from the `properties` and `flavors` tables. Postgres has
 * no `ilike` for an array, and the array operators (`cs`, `ov`) compare whole
 * elements, so a wildcard inside them is just a literal `%`.
 *
 * So a typed term is matched here, in the browser, against the short list of
 * known keys and display names, and the view is then asked for the products
 * that carry any of the matching keys.
 */
export type KeyColumn = "property_names" | "flavor_names";

type KeyedName = { key: string; name: string };

const SOURCE_TABLE = {
  property_names: "properties",
  flavor_names: "flavors",
} as const;

// "Gluten-Free", "gluten_free" and "gluten  free" all compare as "gluten free".
const normalise = (text: string): string =>
  text.toLowerCase().replace(/[\s_-]+/g, " ").trim();

/** The keys whose key or display name contains the typed term. */
export function keysMatching(rows: KeyedName[], term: string): string[] {
  const wanted = normalise(term);
  if (!wanted) return [];
  return rows
    .filter((row) => normalise(row.key).includes(wanted) || normalise(row.name).includes(wanted))
    .map((row) => row.key);
}

/** A Postgres array literal with every element quoted: {"a","b"}. */
const toArrayLiteral = (keys: string[]): string =>
  `{${keys.map((key) => `"${key.replace(/(["\\])/g, "\\$1")}"`).join(",")}}`;

// One search runs several of these lookups, and the lists rarely change, so
// each list is fetched once and reused for a minute.
const KEY_LIST_MAX_AGE_MS = 60_000;
const keyLists = new Map<KeyColumn, { at: number; rows: Promise<KeyedName[]> }>();

export function clearKeyListCache(): void {
  keyLists.clear();
}

function loadKeyList(column: KeyColumn): Promise<KeyedName[]> {
  const cached = keyLists.get(column);
  if (cached && Date.now() - cached.at < KEY_LIST_MAX_AGE_MS) return cached.rows;

  const rows = (async () => {
    const { data, error } = await supabase.from(SOURCE_TABLE[column]).select("key, name");
    if (error) throw error;
    return data ?? [];
  })();
  // A failed fetch must not be remembered.
  rows.catch(() => {
    if (keyLists.get(column)?.rows === rows) keyLists.delete(column);
  });
  keyLists.set(column, { at: Date.now(), rows });
  return rows;
}

/**
 * Add to `combinedResults` the products whose `column` holds a key matching
 * any of `terms`. Sends no request to the view when nothing matches.
 * Throws the PostgREST error if a request fails.
 */
export async function addProductsMatchingKeys(
  column: KeyColumn,
  terms: string[],
  processedIds: Set<string>,
  combinedResults: ProductSearchResult[]
): Promise<void> {
  const rows = await loadKeyList(column);

  const keys = [...new Set(terms.flatMap((term) => keysMatching(rows, term)))];
  if (keys.length === 0) return;

  const { data: products, error } = await supabase
    .from("product_search_view")
    .select("*")
    .filter(column, "ov", toArrayLiteral(keys))
    .limit(20);

  if (error) throw error;

  for (const item of products ?? []) {
    if (item.id && !processedIds.has(item.id)) {
      processedIds.add(item.id);
      combinedResults.push(mapToProductSearchResult(item));
    }
  }
}
