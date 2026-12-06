/**
 * Brand names → slugs, and the logo aliases.
 *
 * Kept apart from `brandLogo.ts` because that file calls `import.meta.glob`,
 * which only exists inside Vite. Everything here is plain TypeScript, so
 * `scripts/brand-audit.ts` can resolve names exactly as the site does.
 */

/**
 * Characters that survive Unicode decomposition and would otherwise be dropped
 * from a slug entirely — "Mølk" must not become "mlk".
 */
const TRANSLITERATIONS: Record<string, string> = {
  ø: "o",
  Ø: "o",
  æ: "ae",
  Æ: "ae",
  å: "a",
  Å: "a",
  ß: "ss",
  đ: "d",
  ð: "d",
  þ: "th",
  ł: "l",
};

/** "Arla Jörd" → "arla-jord", "Oatly!" → "oatly", "BIO+" → "bio-plus". */
export const brandSlug = (name: string | null | undefined): string => {
  if (!name) return "";
  return name
    .split("")
    .map((ch) => TRANSLITERATIONS[ch] ?? ch)
    .join("")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/**
 * Alternate spellings that should resolve to the same file, so one logo can
 * cover a brand the catalogue names inconsistently.
 */
export const LOGO_ALIASES: Record<string, string> = {
  "oatly": "oatly",
  "ah-terra": "ah-terra",
  "albert-heijn-terra": "ah-terra",
  "rewe-beste-wahl": "rewe",
  "rewe-bio": "rewe",
  "edeka-bio-my-veggie": "edeka",
  "edeka-bio": "edeka",
  "edeka-herzstucke": "edeka",
  "dmbio": "dmbio",
  "dm-bio": "dmbio",
  // The carton says Mighty Drinks; the wordmark on it is just Mighty.
  "mighty-drinks": "mighty",
  // Supermarket own-brands carry the retailer's mark: the carton says Vemondo,
  // but the only logo that brand has ever had is Lidl's.
  "vemondo": "lidl",
  "my-vay": "aldi",
  // Milsa is Aldi's own-label (sold at Aldi Nederland), so it carries Aldi's mark.
  "milsa": "aldi",
  // BioBio is Netto Marken-Discount's own-brand, so it carries the retailer's
  // mark — the same reason Vemondo carries Lidl's.
  "biobio": "netto",
  "bio-bio": "netto",
  // vehappy is an EDEKA group line sold through Netto (see brandFacts), so
  // the mark on the shelf it is bought from is Netto's, as with BioBio.
  "vehappy": "netto",
  // Swiss, Belgian and Italian retailers' own-labels carry the retailer's mark.
  "karma": "coop",
  "nice": "coop",
  "boni-selection": "colruyt",
  "amo-essere-bio": "eurospin",
  // "Take it Veggie" is Kaufland's; the cartons are branded K-take it veggie.
  "take-it-veggie": "kaufland",
};
