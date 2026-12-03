/**
 * What we know about the companies behind the cartons.
 *
 * Two halves that keep quite different company, and the split is the point:
 *
 * - **`owner`** is durable. It changes when somebody is acquired, which is
 *   rarely, so it is worth filling in freely and it stays true for years.
 * - **`status`** is perishable. It is only ever a claim about the day someone
 *   checked, so it carries that date and a source, and most brands will never
 *   have one.
 *
 * A brand missing from this file is **unknown**, never "fine". That is the
 * whole reason `brandState` returns three things rather than a boolean: with
 * two, every brand nobody has looked at silently reads as still trading, and
 * the page lies about most of the board by default.
 *
 * Curated in code rather than in a column, for the same reasons the logos are:
 * no migration, no `reviewed` gate on a typo, and every change visible in a
 * diff next to the source it came from.
 */
import { brandSlug } from "./brandNames";

/**
 * Three things get called a "brand" on this board, and they fail in three
 * different ways — which is why this is a field and not a note.
 *
 * - `own-label` — a supermarket's own line. Buyable in one chain, and it
 *   rarely dies; it gets renamed. It wears the retailer's mark, which is what
 *   the LOGO_ALIASES in `brandNames.ts` already encode.
 * - `group` — one brand in a large portfolio. It disappears by portfolio
 *   decision, market by market. Wunda left the UK eighteen months before the
 *   Netherlands.
 * - `independent` — its own company. When one of these goes, the products, the
 *   site and the domain go together, with no warning. DUG did exactly that.
 */
export type BrandOwnerKind = "own-label" | "group" | "independent";

export type BrandOwner = {
  /** The company, as a reader would recognise it. "Danone", not "Danone S.A." */
  name: string;
  kind: BrandOwnerKind;
  /** For an own-label, the chain you can actually buy it in. */
  chain?: string;
};

export type BrandStatus = {
  state: "listed" | "discontinued";
  /** ISO-3166 alpha-2, where the claim is only true of some markets. */
  markets?: string[];
  /** When it went, as far as we know. `YYYY` or `YYYY-MM`. */
  since?: string;
  /** The day a person last verified this. Without it the claim has no shelf life. */
  checked: string;
  source?: string;
};

export type BrandFacts = {
  owner?: BrandOwner;
  status?: BrandStatus;
  /**
   * The thing neither field can hold. A brand is rarely just on or off — it
   * gets pulled from one country, or its owner goes under and somebody buys
   * the name. Flattening that into a state would lose the half that matters.
   */
  note?: string;
  /**
   * Where the company is based, ISO-3166 alpha-2. One answer per brand, which
   * is why it is the home and not the market: Alpro is sold in dozens of
   * countries but is Belgian in exactly one. Where a brand is *sold* is not
   * recorded: the ratings cannot say it either, since a rating's country is
   * where the rater lives. For an own-label, the chain's home.
   */
  origin?: string;
  /**
   * The brand's own site. Dated like `status`, because a domain outlives the
   * company behind it: DUG's became a for-sale page, and a lapsed domain can
   * be bought by anyone. Only linked while the brand is not discontinued.
   * Confirm the domain from a source before adding it — two plausible guesses
   * (sproud.com, berief.de) were both wrong.
   */
  website?: { url: string; checked: string };
};

/**
 * Keyed by the slug `brandSlug` produces, so this file and the logo folder
 * agree by construction rather than by anybody remembering to.
 */
const BRAND_FACTS: Record<string, BrandFacts> = {
  // ── Gone, and this is why the file exists ────────────────────────────
  wunda: {
    owner: { name: "Nestlé", kind: "group" },
    origin: "CH",
    status: {
      state: "discontinued",
      markets: ["GB", "NL"],
      since: "2024-10",
      checked: "2026-08-30",
      source: "https://www.eiwittrends.nl/nestle-merk-wunda-is-niet-meer-te-koop/",
    },
  },
  dug: {
    owner: { name: "Veg of Lund", kind: "independent" },
    origin: "SE",
    status: {
      // dug.se is a parked for-sale page and the parent's certificate no
      // longer matches its own domain.
      state: "discontinued",
      checked: "2026-08-30",
    },
  },

  // ── Checked, and still on a shelf near this board ────────────────────
  // Worth recording precisely because the headline says otherwise. Jörd was
  // dropped from UK retail in January 2025 and reported as discontinued, but
  // it is still sold in Denmark, Sweden and the Netherlands — which is where
  // most of this board shops. A boolean would have called it gone and been
  // wrong for nearly every reader here.
  "arla-jord": {
    owner: { name: "Arla Foods", kind: "group" },
    origin: "DK",
    status: {
      state: "listed",
      checked: "2026-08-30",
      source: "https://www.thegrocer.co.uk/news/arla-scraps-plant-based-j%C3%B6r-brand-from-uk-retail/700309.article",
    },
    note: "Dropped from UK retail in January 2025 and moved to foodservice there. Still sold in Denmark, Sweden and the Netherlands.",
  },

  // ── Supermarket own-labels ───────────────────────────────────────────
  // The chain is the useful half here: it is the difference between "rated 8.1"
  // and "rated 8.1, and only Lidl sells it".
  vemondo: { owner: { name: "Lidl", kind: "own-label", chain: "Lidl" }, origin: "DE" },
  "my-vay": { owner: { name: "Aldi", kind: "own-label", chain: "Aldi" }, origin: "DE" },
  biobio: { owner: { name: "Netto Marken-Discount", kind: "own-label", chain: "Netto" }, origin: "DE" },
  "take-it-veggie": { owner: { name: "Kaufland", kind: "own-label", chain: "Kaufland" }, origin: "DE" },
  "ah-terra": { owner: { name: "Albert Heijn", kind: "own-label", chain: "Albert Heijn" }, origin: "NL" },
  auchan: { owner: { name: "Auchan", kind: "own-label", chain: "Auchan" }, origin: "FR" },
  jumbo: { owner: { name: "Jumbo", kind: "own-label", chain: "Jumbo" }, origin: "NL" },
  picnic: { owner: { name: "Picnic", kind: "own-label", chain: "Picnic" }, origin: "NL" },
  "edeka-bio-my-veggie": { owner: { name: "EDEKA", kind: "own-label", chain: "EDEKA" }, origin: "DE" },
  "rewe-bio": { owner: { name: "REWE", kind: "own-label", chain: "REWE" }, origin: "DE" },
  "bio-plus": { owner: { name: "Superunie", kind: "own-label" }, origin: "NL" },
  dmbio: { owner: { name: "dm-drogerie markt", kind: "own-label", chain: "dm" }, origin: "DE" },
  // Looked like a dead startup — vehappy.eu does not resolve — and is nothing
  // of the sort: an EDEKA group line sold through Netto, so it never had a
  // site of its own. A domain that does not answer is not evidence.
  vehappy: { owner: { name: "EDEKA", kind: "own-label", chain: "Netto" }, origin: "DE" },

  // ── Brands inside a larger portfolio ─────────────────────────────────
  alpro: { owner: { name: "Danone", kind: "group" }, origin: "BE", website: { url: "https://www.alpro.com", checked: "2026-12-03" } },
  "friesche-vlag": { owner: { name: "FrieslandCampina", kind: "group" }, origin: "NL" },
  campina: { owner: { name: "FrieslandCampina", kind: "group" }, origin: "NL" },
  "oddly-good": { owner: { name: "Valio", kind: "group" }, origin: "FI", website: { url: "https://www.oddlygood.com", checked: "2026-12-03" } },
  sojasun: { owner: { name: "Triballat Noyal", kind: "group" }, origin: "FR" },
  elovena: { owner: { name: "Raisio", kind: "group" }, origin: "FI" },
  bjorg: { owner: { name: "Ecotone", kind: "group" }, origin: "FR", website: { url: "https://www.bjorg.fr", checked: "2026-12-03" } },
  zonnatura: { owner: { name: "Ecotone", kind: "group" }, origin: "NL" },
  alnatura: { owner: { name: "Alnatura", kind: "group" }, origin: "DE", website: { url: "https://www.alnatura.de", checked: "2026-12-03" } },
  "fazer-aito": { owner: { name: "Fazer", kind: "group" }, origin: "FI" },

  // provamel.com redirected to Alpro's organic range ("Alpro Bio") when this
  // was checked. That reads like a rebrand inside Danone rather than a brand
  // that stopped, so it is a note and not a status until a source says which.
  provamel: {
    owner: { name: "Danone", kind: "group" },
    origin: "BE",
    note: "Provamel's own site now sends visitors to Alpro's organic range (checked 3 December 2026), so the brand appears to have been folded into Alpro.",
  },

  // ── Their own companies ──────────────────────────────────────────────
  oatly: { owner: { name: "Oatly Group", kind: "independent" }, origin: "SE", website: { url: "https://www.oatly.com", checked: "2026-12-03" } },
  vly: { owner: { name: "vly foods", kind: "independent" }, origin: "DE" },
  berief: { owner: { name: "Berief Food", kind: "independent" }, origin: "DE", website: { url: "https://www.berief-food.de", checked: "2026-12-03" } },
  "rude-health": { owner: { name: "Rude Health", kind: "independent" }, origin: "GB", website: { url: "https://www.rudehealth.com", checked: "2026-12-03" } },
  natumi: { owner: { name: "Natumi", kind: "independent" }, origin: "DE", website: { url: "https://www.natumi.com", checked: "2026-12-03" } },
  joya: { owner: { name: "Joya", kind: "independent" }, origin: "AT", website: { url: "https://www.joya.info", checked: "2026-12-03" } },
  sproud: { owner: { name: "Sproud", kind: "independent" }, origin: "SE", website: { url: "https://www.besproud.com", checked: "2026-12-03" } },
  scotti: { owner: { name: "Riso Scotti", kind: "independent" }, origin: "IT" },
  // The one that came closest to a third entry in the gone list, and is not
  // one: the company went into administration in June 2025 and the brand
  // itself was bought out of it. The name survived its owner.
  // Keyed as the board spells it, not as the logo file is named. The logo
  // aliases map "mighty-drinks" onto mighty.png; facts do not ride on those,
  // so the key here has to be the catalogue's own spelling.
  "mighty-drinks": {
    owner: { name: "The Mighty Kitchen", kind: "independent" },
    origin: "GB",
    note: "Mighty Drinks went into administration in June 2025; the brand and its recipes were bought by The Mighty Kitchen. Whether it is back on a shelf here has not been checked.",
  },
};

/**
 * What we hold on a brand, by the name the board spells it with.
 *
 * Deliberately does **not** go through the logo aliases (`LOGO_ALIASES`). Those exist to
 * borrow a retailer's *artwork* — Vemondo wears Lidl's mark — and ownership
 * must not ride along with them: Lidl being alive says nothing about whether
 * Vemondo still exists. Every alias here is written out on its own line above,
 * with its own facts, precisely so nothing is inherited by accident.
 */
export const brandFacts = (brandName: string | null | undefined): BrandFacts | null => {
  const slug = brandSlug(brandName);
  if (!slug) return null;
  return BRAND_FACTS[slug] ?? null;
};

export type BrandState = "listed" | "discontinued" | "unchecked";

/** Never returns "listed" for a brand nobody has checked. That is the point. */
export const brandState = (brandName: string | null | undefined): BrandState =>
  brandFacts(brandName)?.status?.state ?? "unchecked";

/** How many brands we have recorded anything about — for the index's own copy. */
export const brandFactCount = (): number => Object.keys(BRAND_FACTS).length;

/** Every recorded brand, by slug — for `scripts/brand-audit.ts`, not the page. */
export const allBrandFacts = (): Readonly<Record<string, BrandFacts>> => BRAND_FACTS;
