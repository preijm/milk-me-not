/**
 * Which brands on the board are missing a logo, a home country, a website or
 * a recent status check — ranked by how many ratings each one carries, so the
 * top of the list is where an hour of research pays off most.
 *
 *   npm run brands:audit            # markdown report to stdout
 *   npm run brands:audit -- --json  # the same rows as JSON
 *
 * Read-only: it calls the public `get_aggregated_milk_tests` RPC with the
 * publishable key and reads the logo folder from disk. It resolves names
 * through the same `brandSlug` and `LOGO_ALIASES` the site uses, so "Oatly!"
 * and "Vemondo" count as covered exactly when the page shows a logo for them.
 *
 * The monthly brand-upkeep routine runs this first and works down its list.
 */
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { supabase } from "../src/integrations/supabase/client";
import { LOGO_ALIASES, brandSlug } from "../src/lib/brandNames";
import { allBrandFacts } from "../src/lib/brandFacts";

/** A status or website older than this is due another look. */
const STALE_AFTER_DAYS = 180;

const here = dirname(fileURLToPath(import.meta.url));
const logoDir = join(here, "../src/assets/brand-logos");
const logoSlugs = new Set(
  readdirSync(logoDir)
    .filter((f) => /\.(png|jpe?g|webp|svg|avif)$/i.test(f))
    .map((f) => brandSlug(f.replace(/\.[^.]+$/, ""))),
);
const hasLogo = (slug: string) => logoSlugs.has(slug) || logoSlugs.has(LOGO_ALIASES[slug] ?? "");

const daysSince = (iso: string) => Math.floor((Date.now() - Date.parse(`${iso}T00:00:00Z`)) / 86_400_000);

const { data, error } = await supabase.rpc("get_aggregated_milk_tests");
if (error || !data) {
  console.error("Could not read ratings:", error?.message ?? "no data");
  process.exit(1);
}

type Row = {
  brand: string;
  slug: string;
  ratings: number;
  countries: string[];
  logo: boolean;
  owner: boolean;
  origin: string | null;
  website: string | null;
  state: "listed" | "discontinued" | "unchecked";
  /** Days since the status or website was last checked, whichever is older. */
  staleDays: number | null;
};

const byBrand = new Map<string, { ratings: number; countries: Map<string, number> }>();
for (const row of data) {
  const brand = row.brand_name?.trim();
  if (!brand) continue;
  const entry = byBrand.get(brand) ?? { ratings: 0, countries: new Map() };
  entry.ratings += 1;
  const cc = row.country_code?.trim().toUpperCase();
  if (cc) entry.countries.set(cc, (entry.countries.get(cc) ?? 0) + 1);
  byBrand.set(brand, entry);
}

const facts = allBrandFacts();
const rows: Row[] = [...byBrand].map(([brand, { ratings, countries }]) => {
  const slug = brandSlug(brand);
  const f = facts[slug];
  const checks = [f?.status?.checked, f?.website?.checked].filter((d): d is string => !!d);
  return {
    brand,
    slug,
    ratings,
    countries: [...countries].sort((a, b) => b[1] - a[1]).map(([c]) => c),
    logo: hasLogo(slug),
    owner: !!f?.owner,
    origin: f?.origin ?? null,
    website: f?.website?.url ?? null,
    state: f?.status?.state ?? "unchecked",
    staleDays: checks.length ? Math.max(...checks.map(daysSince)) : null,
  };
});
rows.sort((a, b) => b.ratings - a.ratings || a.brand.localeCompare(b.brand));

// Facts keyed by a slug no brand on the board has — almost always a spelling
// drift ("oddlygood" vs "Oddly Good"), and the page then silently shows nothing.
const onBoard = new Set(rows.map((r) => r.slug));
const orphans = Object.keys(facts).filter((slug) => !onBoard.has(slug));

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ rows, orphans }, null, 2));
  process.exit(0);
}

const total = rows.reduce((n, r) => n + r.ratings, 0);
const share = (pick: (r: Row) => boolean) => {
  const n = rows.filter(pick).reduce((s, r) => s + r.ratings, 0);
  return `${Math.round((100 * n) / total)}% of ratings`;
};
const yes = (b: boolean) => (b ? "✓" : "—");

console.log(`# Brand audit — ${new Date().toISOString().slice(0, 10)}\n`);
console.log(`${rows.length} brands, ${total} ratings.\n`);
console.log(`- Logo: ${share((r) => r.logo)}`);
console.log(`- Home country: ${share((r) => !!r.origin)}`);
console.log(`- Website (or own-label, which has none): ${share((r) => !!r.website || facts[r.slug]?.owner?.kind === "own-label")}`);
console.log(`- Status checked: ${share((r) => r.state !== "unchecked")}\n`);

console.log("| ratings | brand | raters in | logo | owner | origin | website | status | oldest check |");
console.log("| ---: | --- | --- | :-: | :-: | :-: | --- | --- | ---: |");
for (const r of rows) {
  const stale = r.staleDays === null ? "—" : `${r.staleDays}d${r.staleDays > STALE_AFTER_DAYS ? " ⚠" : ""}`;
  console.log(
    `| ${r.ratings} | ${r.brand} | ${r.countries.join(" ")} | ${yes(r.logo)} | ${yes(r.owner)} | ${r.origin ?? "—"} | ${r.website ?? "—"} | ${r.state} | ${stale} |`,
  );
}

if (orphans.length) {
  console.log(`\n**Facts with no matching brand on the board** (check the spelling): ${orphans.join(", ")}`);
}
