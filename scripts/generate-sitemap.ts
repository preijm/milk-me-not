// Runs before `vite dev` and `vite build` (predev/prebuild hooks); writes public/sitemap.xml.
//
// The file is generated, not committed — it is gitignored, because it now
// carries a `lastmod` per product and would otherwise leave a dirty working
// tree behind every dev server start.
//
// `bun run build` does fire prebuild, so what deploys is what this writes.
import { mkdirSync, writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { supabase } from "../src/integrations/supabase/client";
import { brandEntries, buildSitemap, type RatingRow } from "../src/lib/sitemap";
import { brandHeads, type BrandRatingRow } from "../src/lib/brandSeo";
import { productHeads, type ProductFacts, type ProductRatingRow } from "../src/lib/productSeo";
import { BRAND_HEADS_FILE, PRODUCT_HEADS_FILE } from "../src/lib/staticSeo";

const TIMEOUT_MS = 10_000;

/**
 * Every rating, which is how the board itself reads them — the same RPC
 * `useRatingFacts` calls. `milk_tests_aggregated_view` answers anon with zero
 * rows, so it cannot be used here.
 *
 * Note PostgREST's default 1000-row ceiling: 363 rows today, and past 1000 this
 * truncates silently. /results reads the same call and would thin out first.
 *
 * Returns null for "no answer", which is the signal to write the fixed routes
 * alone rather than to fail the build.
 */
async function fetchRatings(): Promise<(RatingRow & ProductRatingRow & BrandRatingRow)[] | null> {
  try {
    const { data, error } = await supabase
      .rpc("get_aggregated_milk_tests")
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

    if (error) throw new Error(error.message);
    if (!Array.isArray(data)) throw new Error("expected an array of ratings");
    return data as (RatingRow & ProductRatingRow & BrandRatingRow)[];
  } catch (err) {
    // A warning rather than a failure, on purpose: a stale or short sitemap is
    // a smaller problem than a deploy that does not happen. GitHub surfaces
    // ::warning:: on the run without turning it red.
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`::warning::sitemap: could not read ratings (${reason}); writing fixed routes only`);
    return null;
  }
}

/**
 * The same view the product page reads, not the names on the ratings: the two
 * spell properties differently ("no_sugar" and "Unsweetened"), and a page drawn
 * from one and then the other would change its labels in front of the reader.
 * Null for "no answer": the files then carry a head and no data.
 */
async function fetchFacts(): Promise<ProductFacts[] | null> {
  try {
    const { data, error } = await supabase
      .from("product_search_view")
      .select("id,brand_name,product_name,is_barista,property_names,flavor_names")
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw new Error(error.message);
    return data as ProductFacts[];
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`::warning::product heads: could not read products (${reason}); writing heads without data`);
    return null;
  }
}

const rows = await fetchRatings();

// One head per rated brand, for brand/<slug>.html, and a sitemap entry each.
// Always written, `{}` on a failed fetch, for the same reason as the products'.
const brands = brandHeads(rows);
const brandsPath = resolve(BRAND_HEADS_FILE);
mkdirSync(dirname(brandsPath), { recursive: true });
writeFileSync(brandsPath, JSON.stringify(brands));
console.log(`brand heads written (${Object.keys(brands).length} brands)`);

const xml = buildSitemap(rows, brandEntries(brands));
writeFileSync(resolve("public/sitemap.xml"), xml);

const count = xml.match(/<loc>/g)?.length ?? 0;
console.log(`sitemap.xml written (${count} entries, ${rows ? `${rows.length} ratings read` : "no ratings"})`);

// The same rows, as one head per rated product. `routeHeads` in vite.config.ts
// reads this after the bundle is written and stamps each into
// dist/product/<id>.html. Always written — `{}` when the fetch failed — so a
// file left over from an earlier run can never ship stale heads.
const heads = productHeads(rows, await fetchFacts());
const headsPath = resolve(PRODUCT_HEADS_FILE);
mkdirSync(dirname(headsPath), { recursive: true });
writeFileSync(headsPath, JSON.stringify(heads));
console.log(`product heads written (${Object.keys(heads).length} products)`);
