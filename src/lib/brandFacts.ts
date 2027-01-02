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
    website: { url: "https://www.arla.dk/produkter/arla-jord/mild-smooth-nordic-oat-drink-596085/", checked: "2026-12-04" },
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
  vemondo: { owner: { name: "Lidl", kind: "own-label", chain: "Lidl" }, origin: "DE", status: { state: "listed", checked: "2026-12-07", source: "https://unternehmen.lidl.de/pressemitteilungen/2026/261029_v-label-award" } },
  "my-vay": { owner: { name: "Aldi", kind: "own-label", chain: "Aldi" }, origin: "DE", status: { state: "listed", checked: "2027-01-02", source: "https://www.prospektangebote.de/geschaefte/aldi-nord/angebote/my-vay-barista-haferdrink-angebot-64600966/" } },
  biobio: { owner: { name: "Netto Marken-Discount", kind: "own-label", chain: "Netto" }, origin: "DE", status: { state: "listed", checked: "2027-01-02", source: "https://www.prospektangebote.de/geschaefte/netto-marken-discount/angebote/biobio-haferdrink-angebot-64470752/" } },
  "take-it-veggie": { owner: { name: "Kaufland", kind: "own-label", chain: "Kaufland" }, origin: "DE" },
  "ah-terra": { owner: { name: "Albert Heijn", kind: "own-label", chain: "Albert Heijn" }, origin: "NL", status: { state: "listed", checked: "2026-12-07", source: "https://www.ah.nl/producten/product/wi462463/ah-terra-plantaardige-haverdrink-ongezoet" } },
  auchan: { owner: { name: "Auchan", kind: "own-label", chain: "Auchan" }, origin: "FR" },
  jumbo: { owner: { name: "Jumbo", kind: "own-label", chain: "Jumbo" }, origin: "NL", status: { state: "listed", checked: "2026-12-07", source: "https://www.jumbo.com/producten/jumbo-haverdrink-ongezoet-1-l-568357PAK" } },
  // Picnic is app-only, so no public page shows the oat drink; the owner, who
  // shops there, confirmed it is still in the range on 7 December 2026.
  picnic: { owner: { name: "Picnic", kind: "own-label", chain: "Picnic" }, origin: "NL", status: { state: "listed", checked: "2026-12-07" } },
  // Renamed, not gone: the release says the organic MY VEGGIE products move
  // into EDEKA Bio, and the rest of MY VEGGIE into EDEKA Herzstücke.
  "edeka-bio-my-veggie": {
    owner: { name: "EDEKA", kind: "own-label", chain: "EDEKA" },
    origin: "DE",
    status: { state: "listed", checked: "2027-01-02", source: "https://verbund.edeka/verbunds-website/presse/pressemitteilungen/2026/edeka_pi_produkt-pr_vegane-produktauswahl.pdf" },
    note: "EDEKA announced in January 2026 that its organic MY VEGGIE products are being folded into the EDEKA Bio range, so newer cartons may say just EDEKA Bio.",
  },
  "rewe-bio": { owner: { name: "REWE", kind: "own-label", chain: "REWE" }, origin: "DE", status: { state: "listed", checked: "2027-01-02", source: "https://www.rewe.de/shop/p/rewe-bio-pflanzlich-hafer-drink-ohne-zuckerzusatz-1l/2587736" } },
  "bio-plus": { owner: { name: "Superunie", kind: "own-label" }, origin: "NL", status: { state: "listed", checked: "2027-01-02", source: "https://www.supermarktscanner.nl/product-vergelijken/bio%20drink" } },
  dmbio: { owner: { name: "dm-drogerie markt", kind: "own-label", chain: "dm" }, origin: "DE", status: { state: "listed", checked: "2026-12-07", source: "https://www.dm.de/p/d/1453941/dmbio-pflanzendrink-haferdrink-natur" } },
  // Superunie's shared brand, carried by the Dutch chains in that buying group.
  melkan: { owner: { name: "Superunie", kind: "own-label" }, origin: "NL", status: { state: "listed", checked: "2027-01-02", source: "https://www.supermarktscanner.nl/product-vergelijken/melkan%20sojadrink" } },
  enerbio: { owner: { name: "Rossmann", kind: "own-label", chain: "Rossmann" }, origin: "DE" },
  "edeka-bio": { owner: { name: "EDEKA", kind: "own-label", chain: "EDEKA" }, origin: "DE" },
  "edeka-herzstucke": { owner: { name: "EDEKA", kind: "own-label", chain: "EDEKA" }, origin: "DE" },
  "rewe-beste-wahl": { owner: { name: "REWE", kind: "own-label", chain: "REWE" }, origin: "DE" },
  "food-for-future": { owner: { name: "REWE Group", kind: "own-label", chain: "Penny" }, origin: "DE" },
  "vega-vita": { owner: { name: "REWE International", kind: "own-label", chain: "Billa" }, origin: "AT" },
  milsa: { owner: { name: "Aldi", kind: "own-label", chain: "Aldi" }, origin: "DE" },
  "monoprix-bio": { owner: { name: "Monoprix", kind: "own-label", chain: "Monoprix" }, origin: "FR" },
  "boni-selection": { owner: { name: "Colruyt Group", kind: "own-label", chain: "Colruyt" }, origin: "BE" },
  "v-love": { owner: { name: "Migros", kind: "own-label", chain: "Migros" }, origin: "CH" },
  karma: { owner: { name: "Coop", kind: "own-label", chain: "Coop" }, origin: "CH" },
  // Coop's "Nice to Save Food" line, made from by-products.
  nice: { owner: { name: "Coop", kind: "own-label", chain: "Coop" }, origin: "CH" },
  "amo-essere-bio": { owner: { name: "Eurospin", kind: "own-label", chain: "Eurospin" }, origin: "IT" },
  // Looked like a dead startup — vehappy.eu does not resolve — and is nothing
  // of the sort: an EDEKA group line sold through Netto, so it never had a
  // site of its own. A domain that does not answer is not evidence.
  vehappy: { owner: { name: "EDEKA", kind: "own-label", chain: "Netto" }, origin: "DE" },

  // ── Brands inside a larger portfolio ─────────────────────────────────
  alpro: { owner: { name: "Danone", kind: "group" }, origin: "BE", website: { url: "https://www.alpro.com", checked: "2026-12-03" }, status: { state: "listed", checked: "2026-12-07", source: "https://www.danone.com/de/de/newsroom/pressemeldungen/alpro-lanciert-ready-to-drink-matcha-mit-kokosnuss.html" } },
  "friesche-vlag": { owner: { name: "FrieslandCampina", kind: "group" }, origin: "NL", website: { url: "https://www.frieschevlag.nl", checked: "2026-12-04" } },
  campina: {
    owner: { name: "FrieslandCampina", kind: "group" },
    origin: "NL",
    website: { url: "https://www.campina.nl/plantaardig", checked: "2026-12-04" },
    status: { state: "listed", checked: "2027-01-02", source: "https://www.campina.nl/plantaardig" },
    note: "Campina still lists its plant-based soy and oat drinks, but Jumbo no longer sells the oat drink online (checked 2 January 2027).",
  },
  "oddly-good": { owner: { name: "Valio", kind: "group" }, origin: "FI", website: { url: "https://www.oddlygood.com", checked: "2026-12-03" } },
  // Bought by Oddlygood, the plant-based company spun out of Valio, in October
  // 2024; it trades on under its own name from the UK.
  // https://vegconomist.com/investments-finance/investments-acquisitions/oddlygood-acquisition-rude-health/
  "rude-health": {
    owner: { name: "Oddlygood", kind: "group" },
    origin: "GB",
    website: { url: "https://www.rudehealth.com", checked: "2026-12-03" },
    status: { state: "listed", checked: "2026-12-07", source: "https://www.grocerygazette.co.uk/2026/07/21/rude-health-expands-chilled-range-at-asda/" },
    note: "Bought by Oddlygood in October 2024; still sold under the Rude Health name, and widened its chilled range at Asda in July 2026.",
  },
  // Triballat Noyal renamed itself Olga on 1 April 2022.
  sojasun: { owner: { name: "Olga", kind: "group" }, origin: "FR", website: { url: "https://www.sojasun.com", checked: "2026-12-04" } },
  elovena: { owner: { name: "Raisio", kind: "group" }, origin: "FI", website: { url: "https://elovena.fi", checked: "2026-12-04" }, status: { state: "listed", checked: "2027-01-02", source: "https://www.minimani.fi/elovena-kaurajuoma-kahviin-1l.html" } },
  bjorg: { owner: { name: "Ecotone", kind: "group" }, origin: "FR", website: { url: "https://www.bjorg.fr", checked: "2026-12-03" }, status: { state: "listed", checked: "2026-12-07", source: "https://www.auchan.fr/bjorg-boisson-vegetale-avoine-bio/pr-C1263864" } },
  zonnatura: { owner: { name: "Ecotone", kind: "group" }, origin: "NL", website: { url: "https://zonnatura.nl", checked: "2026-12-04" } },
  alnatura: { owner: { name: "Alnatura", kind: "group" }, origin: "DE", website: { url: "https://www.alnatura.de", checked: "2026-12-03" }, status: { state: "listed", checked: "2027-01-02", source: "https://www.rewe.de/shop/p/alnatura-bio-hafer-drink-ohne-zucker-1l/7381513" } },
  allos: { owner: { name: "Ecotone", kind: "group" }, origin: "DE", website: { url: "https://www.allos.de", checked: "2026-12-04" }, status: { state: "listed", checked: "2027-01-02", source: "https://www.allos.de/produkte/pflanzliche-drinks/" } },
  // Bought by Wessanen in 2018; Wessanen is now Ecotone.
  "abbot-kinney-s": { owner: { name: "Ecotone", kind: "group" }, origin: "NL", website: { url: "https://abbotkinneys.com", checked: "2026-12-04" } },
  "boom-box": { owner: { name: "Atlantic Grupa", kind: "group" }, origin: "HR", website: { url: "https://boombox.eu", checked: "2026-12-04" } },
  // Tymbark's range, so the link is its page on tymbark.com.
  "just-plants": { owner: { name: "Maspex", kind: "group" }, origin: "PL", website: { url: "https://tymbark.com/produkty/just-plants/", checked: "2026-12-04" }, status: { state: "listed", checked: "2027-01-02", source: "https://tymbark.com/produkty/just-plants/" } },
  "fazer-aito": { owner: { name: "Fazer", kind: "group" }, origin: "FI", website: { url: "https://www.fazer.fi", checked: "2026-12-04" } },

  // provamel.com redirected to Alpro's organic range ("Alpro Bio") when this
  // was checked. That reads like a rebrand inside Danone rather than a brand
  // that stopped, so it is a note and not a status until a source says which.
  provamel: {
    owner: { name: "Danone", kind: "group" },
    origin: "BE",
    note: "Provamel's own site now sends visitors to Alpro's organic range (checked 3 December 2026), so the brand appears to have been folded into Alpro.",
  },

  // ── Their own companies ──────────────────────────────────────────────
  oatly: { owner: { name: "Oatly Group", kind: "independent" }, origin: "SE", website: { url: "https://www.oatly.com", checked: "2026-12-03" }, status: { state: "listed", checked: "2026-12-07", source: "https://www.oatly.com/products/oat-drink/oat-drink-1l" } },
  vly: { owner: { name: "vly foods", kind: "independent" }, origin: "DE", website: { url: "https://www.vlyfoods.com", checked: "2026-12-04" }, status: { state: "listed", checked: "2027-01-02", source: "https://www.vlyfoods.com" } },
  berief: {
    owner: { name: "Unternehmensgruppe Theo Müller", kind: "group" },
    origin: "DE",
    website: { url: "https://www.berief-food.de", checked: "2026-12-03" },
    status: { state: "listed", checked: "2026-12-07", source: "https://www.berief-food.de/produkte/drinks" },
    note: "Bought by Unternehmensgruppe Theo Müller; the sale completed on 6 July 2026, and Berief runs on as its own business unit in Beckum (checked 6 December 2026).",
  },
  natumi: { owner: { name: "Natumi", kind: "independent" }, origin: "DE", website: { url: "https://www.natumi.com", checked: "2026-12-03" }, status: { state: "listed", checked: "2026-12-07", source: "https://www.dm.de/p/d/1670426/natumi-haferdrink-natural" } },
  joya: { owner: { name: "Joya", kind: "independent" }, origin: "AT", website: { url: "https://www.joya.info", checked: "2026-12-03" } },
  sproud: { owner: { name: "Sproud", kind: "independent" }, origin: "SE", website: { url: "https://www.besproud.com", checked: "2026-12-03" } },
  scotti: { owner: { name: "Riso Scotti", kind: "independent" }, origin: "IT", website: { url: "https://www.risoscotti.com", checked: "2026-12-04" } },
  // Spanish (Liquats Vegetals, the old YOSOY), not Dutch, despite where it is rated.
  natrue: { owner: { name: "Liquats Vegetals", kind: "independent" }, origin: "ES", website: { url: "https://natruedrinks.com", checked: "2026-12-04" }, status: { state: "listed", checked: "2026-12-07", source: "https://natruedrinks.com/plant-based-drinks-milks/oat-drink/" } },
  "harvest-moon": { owner: { name: "Whollees", kind: "independent" }, origin: "DE", website: { url: "https://harvestmoon.de", checked: "2026-12-04" } },
  "hofgut-storzeln": { owner: { name: "Hofgut Storzeln", kind: "independent" }, origin: "DE", website: { url: "https://www.hofgutstorzeln.de", checked: "2026-12-04" } },
  "lazy-heroes": { owner: { name: "Lazy Heroes", kind: "independent" }, origin: "DE", website: { url: "https://www.lazy-heroes.com", checked: "2026-12-04" } },
  // moelk.co, not moelk.de: that one is a press wholesaler in Osnabrück.
  molk: { owner: { name: "Mølk", kind: "independent" }, origin: "DE", website: { url: "https://moelk.co", checked: "2026-12-04" } },
  owies: { owner: { name: "Owies", kind: "independent" }, origin: "DE", website: { url: "https://owies.de", checked: "2026-12-04" } },
  pinu: { owner: { name: "Pinù Foods", kind: "independent" }, origin: "DE", website: { url: "https://heypinu.com", checked: "2026-12-04" } },
  tiptoh: {
    owner: { name: "Tiptoh", kind: "independent" },
    origin: "BE",
    website: { url: "https://tiptoh.eu", checked: "2026-12-04" },
    note: "Tiptoh ended its Delhaize listing in late 2024 and stopped its Original, Unsweetened and Chocolate pea drinks; only the Barista is still made, for cafés and its own shop (checked 4 December 2026).",
  },
  mamaschai: { owner: { name: "MamasChai", kind: "independent" }, origin: "NL", website: { url: "https://mamaschai.com", checked: "2026-12-04" } },
  "minor-figures": { owner: { name: "Minor Figures", kind: "independent" }, origin: "GB", website: { url: "https://minorfigures.com", checked: "2026-12-04" } },
  voelkel: { owner: { name: "Voelkel", kind: "independent" }, origin: "DE", website: { url: "https://voelkeljuice.de", checked: "2026-12-04" } },
  "the-bridge-bio": { owner: { name: "The Bridge", kind: "independent" }, origin: "IT", website: { url: "https://thebridgebio.com", checked: "2026-12-04" } },
  // Also The Bridge's, but no search result showed a ViaMia site of its own.
  viamia: { owner: { name: "The Bridge", kind: "independent" }, origin: "IT" },
  ahrenbruder: { owner: { name: "Ährenbrüder", kind: "independent" }, origin: "DE", website: { url: "https://www.aehrenbrueder.de", checked: "2026-12-04" } },
  // A dairy farmer's own oat drink. bayernglueck.de is an unrelated restaurant.
  bayerngluck: { owner: { name: "Bayernglück-Zott", kind: "independent" }, origin: "DE" },
  // The one that came closest to a third entry in the gone list, and is not
  // one: the company went into administration in June 2025 and the brand
  // itself was bought out of it. The name survived its owner.
  // Keyed as the board spells it, not as the logo file is named. The logo
  // aliases map "mighty-drinks" onto mighty.png; facts do not ride on those,
  // so the key here has to be the catalogue's own spelling.
  "mighty-drinks": {
    owner: { name: "The Mighty Kitchen", kind: "independent" },
    origin: "GB",
    website: { url: "https://mightydrinks.com", checked: "2026-12-04" },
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
