import { useMemo } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Seo } from "@/components/Seo";
import {
  ArrowRight,
  BackLink,
  Band,
  BrandMark,
  Display,
  Kicker,
  Lede,
  PlantMark,
  ScoreMark,
  StoryLayout,
} from "@/components/story";
import { ProductIdentity } from "@/components/story/ProductIdentity";
import { ProductSortHeader, ProductSortSheet } from "@/components/brand/ProductSortControls";
import { productSortQuery, readProductSort, sortProducts, type ProductSort } from "@/components/brand/brandProductSort";
import { countriesForBrand, findBrandName, productsForBrand } from "@/components/brand/brandSummary";
import { RATING_FACTS_KEY, fetchRatingFacts } from "@/hooks/useRatingFacts";
import { backState } from "@/lib/backOrigin";
import { brandFacts, brandState } from "@/lib/brandFacts";
import { brandSlug } from "@/lib/brandLogo";

const OWNER_KIND_LABEL = {
  "own-label": "Supermarket own-label",
  group: "Part of a larger group",
  independent: "Independent company",
} as const;

/** "2024-10" → "October 2024". Left as given when it is only a year. */
const readableSince = (since: string) => {
  const [year, month] = since.split("-");
  if (!month) return year;
  const name = new Date(Date.UTC(Number(year), Number(month) - 1, 1)).toLocaleString("en", {
    month: "long",
    timeZone: "UTC",
  });
  return `${name} ${year}`;
};

/** "2026-08-30" → "30 August 2026". A reader should not have to parse ISO. */
const readableDay = (iso: string) => {
  const at = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return iso;
  return at.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
};

const readableMarkets = (codes: string[]) => {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return codes.map((c) => {
    try {
      return names.of(c) ?? c;
    } catch {
      return c;
    }
  });
};

/** Country names that read wrong without "the" in a sentence. */
const WITH_ARTICLE = new Set(["NL", "GB", "US", "CZ", "PH"]);

/** ["NL", "DE", "BE"] → "the Netherlands, Germany and Belgium". */
const countryList = (codes: string[]) => {
  const named = readableMarkets(codes).map((name, i) => (WITH_ARTICLE.has(codes[i]) ? `the ${name}` : name));
  if (named.length <= 1) return named.join("");
  return `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
};

/** "https://www.oatly.com/" → "oatly.com" — what a reader recognises. */
const siteLabel = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * One maker, everything the board has from them, and whether you can still buy
 * any of it.
 *
 * The status panel is the only thing here that is not derived from ratings, and
 * it is deliberately the loudest element on the page when it says a brand has
 * stopped — that is the fact a reader came for and cannot get anywhere else.
 */
const BrandDetail = () => {
  const { brandSlug: slug = "" } = useParams();
  const { data: facts = [], isLoading } = useQuery({
    queryKey: RATING_FACTS_KEY,
    queryFn: fetchRatingFacts,
  });

  const brand = useMemo(() => findBrandName(facts, slug, brandSlug), [facts, slug]);
  const products = useMemo(() => (brand ? productsForBrand(facts, brand) : []), [facts, brand]);
  const ratedIn = useMemo(() => (brand ? countriesForBrand(facts, brand) : []), [facts, brand]);

  // In the query string, like the brand index, so a sorted page is a link. The
  // router state goes along or the back link would forget where you came from.
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = useMemo(() => readProductSort(searchParams), [searchParams]);
  const rows = useMemo(() => sortProducts(products, sort), [products, sort]);
  const setSort = (next: ProductSort) =>
    setSearchParams(productSortQuery(next), { replace: true, state: location.state });

  const ratings = products.reduce((sum, p) => sum + p.n, 0);
  const average = ratings ? products.reduce((sum, p) => sum + p.avg * p.n, 0) / ratings : null;
  const info = brand ? brandFacts(brand) : null;
  const state = brand ? brandState(brand) : "unchecked";
  const status = info?.status;

  if (isLoading) {
    return (
      <StoryLayout>
        <Band ground="cream" size="lg">
          <div className="story-hairline h-96 animate-pulse rounded-3xl bg-white" aria-hidden />
        </Band>
      </StoryLayout>
    );
  }

  if (!brand) {
    return (
      <StoryLayout>
        <Seo
          title="Brand not found — Milk Me Not"
          description="No brand on the board matches this address."
          path={`/brand/${slug}`}
          noindex
        />
        <Band ground="cream" size="lg">
          <Kicker>Nothing here</Kicker>
          <Display as="h1" size="lg" className="mt-4">
            No brand by that name
          </Display>
          <Lede className="mt-4 max-w-136">
            Nobody has rated anything from this maker, or the address is wrong.
          </Lede>
          <Link
            to="/brands"
            className="mt-8 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-story-green-dark no-underline hover:underline"
          >
            See every brand
            <ArrowRight />
          </Link>
        </Band>
      </StoryLayout>
    );
  }

  const owner = info?.owner;
  const gone = state === "discontinued";
  const origin = info?.origin;
  const website = gone ? undefined : info?.website;

  return (
    <StoryLayout>
      <Seo
        title={`${brand} — every rating | Milk Me Not`}
        description={
          gone
            ? `${brand} has been discontinued. ${ratings} community rating${ratings === 1 ? "" : "s"} of their plant milks are still on Milk Me Not.`
            : `${ratings} community rating${ratings === 1 ? "" : "s"} of ${brand} plant milks, averaging ${average?.toFixed(1)} on Milk Me Not.`
        }
        path={`/brand/${slug}`}
      />

      {/* Phone-only padding, as on /brands: first band of the page, and the
          seam into the product list below was 96px of nothing on a phone. */}
      <Band ground="cream" size="lg" className="pb-8 pt-8 sm:pb-10 sm:pt-12 lg:pb-12 lg:pt-12">
        <BackLink to="/brands">All brands</BackLink>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <BrandMark brand={brand} className="h-16 w-16 text-[1rem]" radius="rounded-2xl" />
          <div className="min-w-0">
            {owner && (
              <Kicker>
                {owner.kind === "own-label" && owner.chain
                  ? `${owner.chain} own-label`
                  : owner.name}
              </Kicker>
            )}
            <Display as="h1" size="lg" className={owner ? "mt-2" : undefined}>
              {brand}
            </Display>
          </div>
        </div>

        {/* The one fact that is not a number. Loud when it says a brand has
            gone, because that is what changes what a reader does next. */}
        {gone && status && (
          <div className="mt-8 max-w-2xl rounded-[1.25rem] bg-story-amber-light px-5 py-4">
            <p className="text-[0.9375rem] font-bold text-story-amber-dark">
              Discontinued — you cannot buy this any more
            </p>
            <p className="mt-1 text-[0.8125rem] font-medium leading-relaxed text-story-amber-dark/90">
              {status.markets?.length
                ? `Withdrawn from ${readableMarkets(status.markets).join(" and ")}`
                : "Withdrawn"}
              {status.since ? ` by ${readableSince(status.since)}` : ""}. Checked {readableDay(status.checked)}.
              {status.source && (
                <>
                  {" "}
                  <a
                    href={status.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold underline"
                  >
                    Source
                  </a>
                </>
              )}
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 sm:mt-8">
          <ScoreMark score={average} size="lg" />
          <div className="text-[0.9375rem] font-medium text-story-muted">
            {ratings} rating{ratings === 1 ? "" : "s"} across {products.length} product
            {products.length === 1 ? "" : "s"}
          </div>
        </div>

        {/* Said in a sentence rather than a chip, and only when there is
            something to say. A brand nobody has checked used to read "We do
            not know whether this is still on sale. Nobody has checked." — under
            Alpro, with 51 ratings and one from this month, that reads as a
            broken page rather than an honest gap. Silence is the right way to
            say "nothing to report". */}
        {state === "listed" && (
          <p className="mt-5 max-w-2xl text-[0.9375rem] font-medium text-story-muted">
            Still on sale, as far as we know
            {status?.checked ? <> — checked {readableDay(status.checked)}</> : null}.
          </p>
        )}

        {owner && (
          <p className="mt-3 max-w-2xl text-[0.875rem] font-medium text-story-muted sm:mt-6">
            {OWNER_KIND_LABEL[owner.kind]}
            {owner.kind === "own-label" && owner.chain ? (
              <> — sold at {owner.chain}, and nowhere else.</>
            ) : (
              <> — {owner.name}.</>
            )}
          </p>
        )}

        {/* Two different countries, on purpose. Where the company is based is
            one curated answer; where it has been rated comes off the ratings
            and is the one a reader can act on. The link is withheld once a
            brand is gone: its domain is the first thing to lapse, and a lapsed
            domain can be bought by anyone. */}
        {(origin || ratedIn.length > 0 || website) && (
          <p
            className={`max-w-2xl text-[0.875rem] font-medium text-story-muted ${owner ? "mt-2" : "mt-3 sm:mt-6"}`}
          >
            {origin && <>Based in {countryList([origin])}. </>}
            {ratedIn.length > 0 && <>Rated in {countryList(ratedIn)}. </>}
            {website && (
              <a
                href={website.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-story-green-dark underline-offset-2 hover:underline"
              >
                {siteLabel(website.url)} ↗
              </a>
            )}
          </p>
        )}

        {/* The half a state cannot hold: pulled from one country, or bought
            out of its owner's administration. Without this the page would
            round both of those to "still listed" and say nothing. */}
        {info?.note && (
          <p className="mt-3 max-w-2xl border-l-2 border-story-ink/12 pl-4 text-[0.875rem] font-medium leading-relaxed text-story-muted">
            {info.note}
            {status?.source && (
              <>
                {" "}
                <a
                  href={status.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-story-green-dark underline-offset-2 hover:underline"
                >
                  Source
                </a>
              </>
            )}
          </p>
        )}
      </Band>

      <Band ground="paper" size="lg" className="pt-8">
        <div className="flex items-center justify-between gap-3">
          <Display as="h2" size="md">
            {products.length === 1 ? "One product, rated" : `${products.length} products, rated`}
          </Display>
          {products.length > 1 && <ProductSortSheet sort={sort} onSort={setSort} />}
        </div>

        {/* Laid out like the scoreboard and the brand index beside it: column
            heads, a mark on every row, the ratings in their own column and the
            score with its tier word. It was a bare list of names and numbers
            and read as unfinished next to them. The mark is the plant, not the
            logo — every row here is the same brand. */}
        <div className="story-hairline mt-5 rounded-[1.25rem] bg-white px-4 pb-1 pt-2 sm:mt-8 sm:px-6 sm:pt-5 lg:px-8">
          <ProductSortHeader sort={sort} onSort={setSort} />

          <ul className="story-rows flex flex-col sm:-mx-3">
            {rows.map((p) => {
              const ratingsLabel = `${p.n} rating${p.n === 1 ? "" : "s"}`;
              const row = (
                <>
                  <PlantMark product={p.product} className="h-12 w-12" />
                  {/* The same identity block the scoreboard uses, badges and
                      all: a product's name is its plant base, so the flavour
                      and property badges are what tell two Alpro "Soya"
                      cartons apart. */}
                  <span className="min-w-0 flex-1">
                    <ProductIdentity
                      brand={brand}
                      product={p.product}
                      properties={p.properties}
                      flavors={p.flavors}
                      isBarista={p.isBarista}
                      size="lg"
                      showMark={false}
                      showBrand={false}
                      badgesBelow
                    />
                    {/* On a phone the ratings column folds under the name. */}
                    <span className="mt-1 block text-[0.75rem] font-medium text-story-muted-2 md:hidden">
                      {ratingsLabel}
                    </span>
                  </span>
                  <span className="hidden w-24 shrink-0 text-right font-sans text-[0.9375rem] font-bold text-story-muted md:block">
                    {p.n}
                  </span>
                  <ScoreMark
                    score={p.avg}
                    size="md"
                    className="shrink-0 flex-row items-baseline justify-end gap-2.5 md:w-36"
                  />
                  <ArrowRight className="hidden shrink-0 text-story-muted-2 transition-transform group-hover:translate-x-0.5 group-hover:text-story-ink md:block" />
                </>
              );
              return (
                <li key={p.productId ?? p.product} className="border-b border-story-ink/8 last:border-b-0">
                  {p.productId ? (
                    <Link
                      to={`/product/${p.productId}`}
                      state={backState(location, brand)}
                      className="group flex items-center gap-4 rounded-xl py-4 no-underline sm:px-3 transition-colors hover:bg-story-cream-2 focus-visible:bg-story-cream-2 focus-visible:outline-hidden sm:py-5"
                    >
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 py-4 sm:px-3 sm:py-5">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {gone && (
          <p className="mt-6 max-w-2xl text-[0.875rem] font-medium text-story-muted">
            These ratings stay. Somebody drank it and said what they thought, and that is still true — it just is not
            shopping advice any more.
          </p>
        )}
      </Band>
    </StoryLayout>
  );
};

export default BrandDetail;
