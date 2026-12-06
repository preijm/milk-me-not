/**
 * The brand overview: every brand on the board, what we hold on it, how
 * complete that is, and what is worth doing next.
 *
 *   npm run brands:audit                     # summary and to-do list to stdout
 *   npm run brands:audit -- --write          # also refresh docs/brands/
 *   npm run brands:audit -- --json           # everything as JSON
 *
 * `--write` regenerates two committed files, which the monthly brand-upkeep
 * routine refreshes in its pull request so the diff shows what changed:
 *
 * - `docs/brands/brands.csv` — one row per brand, opens in Excel.
 * - `docs/brands/README.md`  — coverage percentages and the to-do list.
 *
 * Read-only otherwise: it calls the public `get_aggregated_milk_tests` RPC
 * with the publishable key and reads the logo folder from disk, resolving
 * names through the same `brandSlug` and `LOGO_ALIASES` the site uses.
 *
 * ## Targets, not completeness
 *
 * Most of the 70-odd brands have one or two ratings, and plenty of them have
 * no usable logo anywhere (see the logo README). Chasing 100% would cost a
 * download on every build for brands nobody looks at. So each field has a
 * rating threshold: a brand at or above it is *expected* to have the field,
 * and only those show up as to-dos. Brands new this month are always listed,
 * because the first look is the cheap one.
 */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { supabase } from "../src/integrations/supabase/client";
import { LOGO_ALIASES, brandSlug } from "../src/lib/brandNames";
import { allBrandFacts } from "../src/lib/brandFacts";

/** Ratings at which a brand is expected to have each field. */
const TARGETS = {
  owner: 2,
  origin: 2,
  website: 2,
  status: 3,
  logo: 3,
} as const;

/** A status or website checked longer ago than this is due another look. */
const STALE_AFTER_DAYS = 180;

/** A brand whose first rating is this recent counts as new. */
const NEW_WITHIN_DAYS = 31;

/**
 * Brands already searched for a logo and found to have none usable — the
 * reasons are in src/assets/brand-logos/README.md. They stay off the to-do
 * list so the routine does not search for them again every month.
 */
const LOGO_RULED_OUT: Record<string, string> = {
  allos: "only a light yellow-green mark",
  elovena: "only a white-on-transparent logo",
  "just-plants": "no published mark",
  wunda: "discontinued",
  dug: "discontinued",
  zonnatura: "no logo file on its site",
  "monoprix-bio": "mark is 7:1 and faint",
  enerbio: "Rossmann marks are all ~7:1",
  "v-love": "Migros mark is light orange, 153 against white",
  "boom-box": "wordmark is cream (#fffef1), invisible on the white tile",
  tiptoh: "publishes only yellow (197 against white) and white logos",
};

const here = dirname(fileURLToPath(import.meta.url));
const logoDir = join(here, "../src/assets/brand-logos");
const outDir = join(here, "../docs/brands");

const logoSlugs = new Set(
  readdirSync(logoDir)
    .filter((f) => /\.(png|jpe?g|webp|svg|avif)$/i.test(f))
    .map((f) => brandSlug(f.replace(/\.[^.]+$/, ""))),
);
const hasLogo = (slug: string) => logoSlugs.has(slug) || logoSlugs.has(LOGO_ALIASES[slug] ?? "");

const today = new Date().toISOString().slice(0, 10);
const daysSince = (iso: string) => Math.floor((Date.now() - Date.parse(iso.length === 10 ? `${iso}T00:00:00Z` : iso)) / 86_400_000);

const { data, error } = await supabase.rpc("get_aggregated_milk_tests");
if (error || !data) {
  console.error("Could not read ratings:", error?.message ?? "no data");
  process.exit(1);
}

type Row = {
  brand: string;
  slug: string;
  ratings: number;
  firstRated: string | null;
  latestRated: string | null;
  isNew: boolean;
  logo: boolean;
  owner: string | null;
  ownerKind: string | null;
  origin: string | null;
  website: string | null;
  websiteChecked: string | null;
  status: "listed" | "discontinued" | "unchecked";
  statusChecked: string | null;
  /** What this brand is missing that its rating count says it should have. */
  todo: string[];
};

// Ratings imported before the site existed carry the epoch; they are not dates.
const realDate = (v: string | null | undefined) => (v && v >= "2000" ? v.slice(0, 10) : null);

const byBrand = new Map<string, { ratings: number; first: string | null; latest: string | null }>();
for (const r of data) {
  const brand = r.brand_name?.trim();
  if (!brand) continue;
  const e = byBrand.get(brand) ?? { ratings: 0, first: null, latest: null };
  e.ratings += 1;
  const d = realDate(r.created_at);
  if (d && (!e.first || d < e.first)) e.first = d;
  if (d && (!e.latest || d > e.latest)) e.latest = d;
  byBrand.set(brand, e);
}

const facts = allBrandFacts();
const rows: Row[] = [...byBrand].map(([brand, { ratings, first, latest }]) => {
  const slug = brandSlug(brand);
  const f = facts[slug];
  const status = f?.status?.state ?? "unchecked";
  const gone = status === "discontinued";
  const ownLabel = f?.owner?.kind === "own-label";
  const isNew = !!first && daysSince(first) <= NEW_WITHIN_DAYS;
  const due = (field: keyof typeof TARGETS) => isNew || ratings >= TARGETS[field];

  const todo: string[] = [];
  if (!f?.owner && due("owner")) todo.push("owner");
  if (!f?.origin && due("origin")) todo.push("origin");
  if (!f?.website && !ownLabel && !gone && due("website")) todo.push("website");
  if (!hasLogo(slug) && !LOGO_RULED_OUT[slug] && !gone && due("logo")) todo.push("logo");
  if (status === "unchecked" && due("status")) todo.push("status");
  if (f?.status && daysSince(f.status.checked) > STALE_AFTER_DAYS) todo.push("recheck status");
  if (f?.website && daysSince(f.website.checked) > STALE_AFTER_DAYS) todo.push("recheck website");

  return {
    brand,
    slug,
    ratings,
    firstRated: first,
    latestRated: latest,
    isNew,
    logo: hasLogo(slug),
    owner: f?.owner?.name ?? null,
    ownerKind: f?.owner?.kind ?? null,
    origin: f?.origin ?? null,
    website: f?.website?.url ?? null,
    websiteChecked: f?.website?.checked ?? null,
    status,
    statusChecked: f?.status?.checked ?? null,
    todo,
  };
});
rows.sort((a, b) => b.ratings - a.ratings || a.brand.localeCompare(b.brand));

// Facts keyed by a slug no brand on the board has — almost always a spelling
// drift ("oddlygood" vs "Oddly Good"), and the page then silently shows nothing.
const onBoard = new Set(rows.map((r) => r.slug));
const orphans = Object.keys(facts).filter((slug) => !onBoard.has(slug));

// ── Coverage ────────────────────────────────────────────────────────────
type Field = { label: string; has: (r: Row) => boolean; applies: (r: Row) => boolean; target: number };
const FIELDS: Field[] = [
  { label: "Logo", has: (r) => r.logo, applies: (r) => r.status !== "discontinued", target: TARGETS.logo },
  { label: "Owner", has: (r) => !!r.owner, applies: () => true, target: TARGETS.owner },
  { label: "Based in", has: (r) => !!r.origin, applies: () => true, target: TARGETS.origin },
  {
    label: "Website",
    has: (r) => !!r.website,
    // Own-labels have no site of their own, and a gone brand is never linked.
    applies: (r) => r.ownerKind !== "own-label" && r.status !== "discontinued",
    target: TARGETS.website,
  },
  { label: "Status checked", has: (r) => r.status !== "unchecked", applies: () => true, target: TARGETS.status },
];

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "—");
const coverage = FIELDS.map((f) => {
  const pool = rows.filter(f.applies);
  const targeted = pool.filter((r) => r.ratings >= f.target);
  const ratings = pool.reduce((s, r) => s + r.ratings, 0);
  return {
    field: f.label,
    brands: pct(pool.filter(f.has).length, pool.length),
    ratings: pct(pool.filter(f.has).reduce((s, r) => s + r.ratings, 0), ratings),
    target: `${f.target}+ ratings`,
    atTarget: `${targeted.filter(f.has).length} / ${targeted.length}`,
  };
});

const totalRatings = rows.reduce((s, r) => s + r.ratings, 0);
const newBrands = rows.filter((r) => r.isNew);
const todo = rows.filter((r) => r.todo.length);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ date: today, targets: TARGETS, coverage, rows, orphans }, null, 2));
  process.exit(0);
}

// ── Markdown summary ────────────────────────────────────────────────────
const md: string[] = [];
md.push(`# Brand overview — ${today}`, "");
md.push(
  "Generated by `npm run brands:audit -- --write`; do not edit by hand. The full",
  "list, one row per brand, is [brands.csv](brands.csv) (opens in Excel).",
  "",
);
md.push(`**${rows.length} brands, ${totalRatings} ratings.** ${newBrands.length} new in the last ${NEW_WITHIN_DAYS} days.`, "");
md.push("## Coverage", "");
md.push(
  "*Brands*: share of brands that have it. *Ratings*: share of all ratings whose",
  "brand has it, i.e. how often a reader sees it. *At target*: of the brands with",
  "enough ratings to be expected to have it, how many do.",
  "",
);
md.push("| | Brands | Ratings | Target | At target |", "| --- | ---: | ---: | --- | ---: |");
for (const c of coverage) md.push(`| ${c.field} | ${c.brands} | ${c.ratings} | ${c.target} | ${c.atTarget} |`);
md.push("");

md.push(`## New this month (${newBrands.length})`, "");
if (newBrands.length) {
  for (const r of newBrands) md.push(`- **${r.brand}** — ${r.ratings} rating${r.ratings === 1 ? "" : "s"}, first ${r.firstRated}${r.todo.length ? `; needs ${r.todo.join(", ")}` : ""}`);
} else {
  md.push("None.");
}
md.push("");

md.push(`## To do (${todo.length} brands)`, "");
md.push(`Most-rated first. A brand is listed when it has enough ratings for a field and lacks it, is new, or was checked over ${STALE_AFTER_DAYS} days ago.`, "");
if (todo.length) {
  md.push("| Ratings | Brand | Needs |", "| ---: | --- | --- |");
  for (const r of todo) md.push(`| ${r.ratings} | ${r.brand}${r.isNew ? " 🆕" : ""} | ${r.todo.join(", ")} |`);
} else {
  md.push("Nothing — every brand meets its targets.");
}
md.push("");

const ruledOut = rows.filter((r) => LOGO_RULED_OUT[r.slug] && !r.logo);
if (ruledOut.length) {
  md.push("## Logos ruled out", "");
  for (const r of ruledOut) md.push(`- ${r.brand}: ${LOGO_RULED_OUT[r.slug]}`);
  md.push("");
}

if (orphans.length) {
  md.push("## Facts with no brand on the board", "", `Check the spelling: ${orphans.join(", ")}`, "");
}

console.log(md.join("\n"));

// ── Files ───────────────────────────────────────────────────────────────
if (process.argv.includes("--write")) {
  const cell = (v: string | number | boolean | null) => {
    const s = v === null ? "" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    "brand", "ratings", "first_rated", "latest_rated", "new",
    "logo", "owner", "owner_kind", "based_in", "website", "website_checked",
    "status", "status_checked", "needs",
  ];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.brand, r.ratings, r.firstRated, r.latestRated, r.isNew,
        r.logo, r.owner, r.ownerKind, r.origin, r.website, r.websiteChecked,
        r.status, r.statusChecked, r.todo.join("; "),
      ].map(cell).join(","),
    );
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "brands.csv"), lines.join("\n") + "\n");
  writeFileSync(join(outDir, "README.md"), md.join("\n"));
  console.error(`Wrote docs/brands/brands.csv and docs/brands/README.md`);
}
