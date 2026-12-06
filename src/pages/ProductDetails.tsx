import { Fragment, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { QuickRateSheet } from "@/components/story/QuickRateSheet";
import { humanizeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { productSeo } from "@/lib/productSeo";
import { BrandMark } from "@/components/story/BrandMark";
import { brandSlug } from "@/lib/brandLogo";
import {
  BackLink,
  ArrowRight,
  Band,
  BaristaGlyph,
  Display,
  Kicker,
  Lede,
  MilkDrop,
  PageEdge,
  ScoreMark,
  SectionHead,
  StoryButton,
  StoryCard,
  StoryLayout,
  StoryLinkButton,
  useRateCta,
} from "@/components/story";
import { useProductStory, type ProductStory } from "@/components/product/useProductStory";
import { RecentRatings } from "@/components/product/RecentRatings";
import { productRanks, type ProductRank } from "@/components/product/productRanks";
import { useAggregatedResults } from "@/hooks/useAggregatedResults";

const BackToRatings = () => <BackLink to="/results">All ratings</BackLink>;

const RANKING = { column: "avg_rating", direction: "desc" as const };

const ProductDetails = () => {
  const { productId } = useParams<{ productId: string }>();
  const { story, isLoading, notFound } = useProductStory(productId);
  const cta = useRateCta();
  const [quickRateOpen, setQuickRateOpen] = useState(false);
  // The scoreboard's own query, shared with /results, so this costs no request
  // the page was not already making for its rating count.
  const { data: board = [] } = useAggregatedResults(RANKING);
  const ranks = useMemo(() => (productId ? productRanks(board, productId) : []), [board, productId]);

  // Signed-in readers rate the carton they are already looking at without
  // leaving the page. Everyone else goes to sign-up, which is what the shared
  // CTA already does — previously this button sent even signed-in readers to a
  // blank /add, throwing away the product they had just chosen.
  const onRateClick = () => {
    if (cta.isAuthed && productId) setQuickRateOpen(true);
    else cta.go();
  };

  if (notFound) {
    return (
      <StoryLayout>
        <Seo
          title="Carton not found — Milk Me Not"
          description="We couldn't find that plant-milk product on Milk Me Not."
          path={`/product/${productId ?? ""}`}
          noindex
        />
        <Band ground="feature" size="md" className="flex min-h-[56vh] flex-col items-center justify-center text-center">
          <div aria-hidden className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 text-story-green opacity-15">
            <MilkDrop size={260} variant="solid" />
          </div>
          <div className="relative">
            <Kicker className="justify-center">Page not found</Kicker>
            <Display size="xl" className="mt-5 text-story-feature-ink">
              We don&apos;t have
              <br />
              that carton.
            </Display>
            <Lede className="mx-auto mt-5 max-w-md">
              It may have been renamed, merged with another listing, or never rated at all. Try the board — or be the
              one who adds it.
            </Lede>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <StoryButton onClick={cta.go} tone="paper">
                {cta.label}
                <ArrowRight />
              </StoryButton>
              <StoryLinkButton to="/results" tone="outline">
                See every product
              </StoryLinkButton>
            </div>
          </div>
        </Band>
      </StoryLayout>
    );
  }

  // This skeleton serves two states. While loading it must not say noindex:
  // Googlebot renders the page and can act on a noindex it sees mid-render,
  // even one the loaded page removes a moment later. A fetch that failed ends
  // here too, with no story and no notFound, and that one should stay out.
  if (isLoading || !story) {
    return (
      <StoryLayout>
        <Seo
          title="Loading — Milk Me Not"
          description="Community reviews and ratings of plant-based milk products."
          path={`/product/${productId ?? ""}`}
          noindex={!isLoading}
        />
        <Band ground="cream" size="hero" className="pt-6 sm:pt-10">
          <div className="animate-pulse">
            <div className="h-3 w-40 rounded-full bg-story-ink/10" />
            <div className="mt-6 h-14 w-4/5 max-w-xl rounded-2xl bg-story-ink/10 sm:h-16" />
            <div className="mt-4 h-14 w-3/5 max-w-lg rounded-2xl bg-story-ink/10 sm:h-16" />
            <div className="mt-8 flex gap-2">
              <div className="h-7 w-24 rounded-full bg-story-ink/10" />
              <div className="h-7 w-20 rounded-full bg-story-ink/10" />
            </div>
            <div className="mt-8 h-40 max-w-md rounded-[1.25rem] bg-story-ink/[0.07]" />
          </div>
        </Band>
      </StoryLayout>
    );
  }

  // Shared with the build, which writes the same head into product/<id>.html.
  const { title: productTitle, description: productDescription } = productSeo(story);
  const productJsonLd =
    story.count && story.avgScore
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${story.brandName} ${story.productName}`,
          brand: { "@type": "Brand", name: story.brandName },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: story.avgScore.toFixed(2),
            reviewCount: story.count,
            bestRating: "10",
            worstRating: "1",
          },
        }
      : undefined;

  // Barista is a chip again, in the same coffee the badge wears everywhere
  // else. It was folded into the kicker while the kicker was
  // the brand line — "KARMA · Barista blend" — so that the page did not say it
  // twice. The brand has its own row now, and prose that reads "Karma · Barista
  // blend" beside a logo would be claiming the blend is part of the name.
  const chips = [
    ...(story.isBarista ? [{ key: "barista", label: "Barista", barista: true }] : []),
    ...humanizeLabels(story.properties).map((label) => ({ key: `p:${label}`, label, barista: false })),
    ...humanizeLabels(story.flavors).map((label) => ({ key: `f:${label}`, label, barista: false })),
  ];

  return (
    <StoryLayout hideMobileCta>
      <Seo
        title={productTitle}
        description={productDescription}
        path={`/product/${productId ?? ""}`}
        type="product"
        jsonLd={productJsonLd}
      />

      {/* ── Hero: the verdict ────────────────────────────────────────── */}
      {/* Sized for what most cartons have, which is two or three ratings: the
          name, the score and the one thing to do next, on the first screen.
          It used to be a homepage-scale hero with a decorative disc, and a
          second "See more ratings" button that only led back to the board —
          the back link above already does that. */}
      <Band ground="cream" size="sm" className="pb-8 pt-6 sm:pb-10 sm:pt-8">
        <BackToRatings />

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center lg:gap-14">
          <div>
            {/* The brand, said like a brand.

                It used to be a Kicker: 11px, uppercase, letter-spaced, green,
                with a 28px rule in front of it. That is this site's section
                label — the thing that opens "The community verdict" and "What
                changed" — so the maker's name was wearing the costume of a
                heading, and "KARMA" read as the name of the section rather
                than the name of whoever makes this carton.

                A mark and a name instead, the same pairing the board, the feed
                and every dialog use to say who made something. For the 25
                brands we hold a logo for it is unmistakable; for the rest the
                initials tile is still recognisably an avatar for a maker. */}
            {/* A link, and one of the few places it can be: the brand line in
                `ProductIdentity` is already inside the row's own <Link> on the
                board and the feed, so linking it there would nest anchors. Here
                the row belongs to nobody, so it can carry the brand page. */}
            <Link
              to={`/brand/${brandSlug(story.brandName)}`}
              className="group inline-flex items-center gap-3 no-underline"
            >
              <BrandMark
                brand={story.brandName}
                className="h-12 w-12 text-[0.8125rem]"
                radius="rounded-xl"
              />
              <p
                className="min-w-0 text-[1.0625rem] font-bold uppercase tracking-[0.08em] text-story-ink-2 group-hover:underline"
                translate="no"
              >
                {story.brandName}
              </p>
            </Link>

            <Display as="h1" size="xl" className="mt-4 text-story-ink">
              {story.productName}
            </Display>

            {/* What the carton is (barista, flavour, fat) and, after it, what
                most raters said about the price. The rating count used to sit
                here too; it is the ratings section's heading now, beside the
                ratings it counts. */}
            {(chips.length > 0 || story.topPriceQuality) && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {chips.map((c) => (
                  <li
                    key={c.key}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.75rem] font-bold uppercase tracking-[0.06em]",
                      c.barista
                        ? "bg-story-coffee-light text-story-coffee"
                        : "border-[1.5px] border-story-ink/12 text-story-ink-2",
                    )}
                  >
                    {c.barista && <BaristaGlyph size={13} />}
                    {c.label}
                  </li>
                ))}
                {story.topPriceQuality && (
                  <li
                    className="flex items-center rounded-full px-3 py-1 text-[0.75rem] font-bold uppercase tracking-[0.06em]"
                    style={{ backgroundColor: story.topPriceQuality.light, color: story.topPriceQuality.ink }}
                  >
                    {story.topPriceQuality.label}
                  </li>
                )}
              </ul>
            )}

            {story.count === 0 && (
              <Lede className="mt-5 max-w-lg">Nobody has rated this one yet. Yours would be the first.</Lede>
            )}

            {/* Where people found it and drank it, gathered from the ratings.
                A hint, not a stockist list: three ratings cannot say where it
                is not sold, and a bare "Bought at EDEKA" read as "only at
                EDEKA". Hence "so far". The country is the rating's own (where
                the rater drank it), the same one its dialog shows. Set like
                the brand page's details, names in bold. */}
            {(story.shops.length > 0 || story.countries.length > 0) && (
              <p className="mt-3 max-w-2xl text-[0.875rem] font-medium text-story-muted">
                <WhereLine story={story} />
              </p>
            )}

            {/* Phones get the score directly under the name, full width —
                this page's entire job is selling this one number. */}
            <VerdictCard story={story} ranks={ranks} className="mt-6 lg:hidden" />
          </div>

          {/* No rate button here any more: it is the first tile of the
              ratings below, beside the ratings it would join. */}
          <VerdictCard story={story} ranks={ranks} className="hidden lg:block" />
        </div>
      </Band>

      <PageEdge into="paper" />

      {/* ── The ratings ──────────────────────────────────────────────── */}
      {/* Photo tiles, newest first, the reader's own "Rate it yourself"
          first among them.

          This band used to hold a tier histogram and a price breakdown from
          five ratings up, then a list for members and a "members only" box for
          everyone else. Most cartons have two or three ratings, so most
          visitors saw only the box — while the feed showed that same visitor
          every note and photo with the name blurred. The tiles follow the
          feed's rule, and a photo is how you check that the carton someone
          rated is the one in your hand. The detail is one tap away. */}
      <Band ground="paper" size="md" className="pt-6 sm:pt-8 lg:pt-10">
        <SectionHead
          title={story.count > 0 ? `${story.count} ${story.count === 1 ? "rating" : "ratings"}` : "No ratings yet"}
          size="md"
          lede={
            story.count > 0
              ? "Tap one to see who rated it, how they drank it and where they bought it."
              : `No scores yet for ${story.brandName} ${story.productName}. Yours would be the first.`
          }
        />
        <div className="mt-6">
          <RecentRatings ratings={story.ratings} isAuthed={story.isAuthed} onJoin={cta.go} onRate={onRateClick} />
        </div>
      </Band>

      {productId && (
        <QuickRateSheet
          open={quickRateOpen}
          onOpenChange={setQuickRateOpen}
          productId={productId}
          productName={story.productName}
          brandName={story.brandName}
        />
      )}
    </StoryLayout>
  );
};

/** How many names to show before "and N more". */
const NAME_LIMIT = 3;

/** "EDEKA", "EDEKA and Lidl", "EDEKA, Lidl and Rewe", "EDEKA, Lidl, Rewe and 2 more". */
const NameList = ({ names }: { names: string[] }) => {
  const shown = names.slice(0, NAME_LIMIT);
  const rest = names.length - shown.length;
  const items: React.ReactNode[] = shown.map((name) => (
    <span key={name} className="font-bold text-story-ink" translate="no">
      {name}
    </span>
  ));
  if (rest > 0) items.push(<span key="__more">{rest} more</span>);
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && (i === items.length - 1 ? " and " : ", ")}
          {item}
        </Fragment>
      ))}
    </>
  );
};

/**
 * "Spotted so far at EDEKA and Lidl, and drunk in Germany."
 * "Spotted so far at EDEKA." / "Drunk so far in Germany and Austria."
 */
const WhereLine = ({ story }: { story: Pick<ProductStory, "shops" | "countries"> }) => {
  const shops = story.shops.map((s) => s.name);
  const countries = story.countries.map((c) => c.name);
  if (shops.length > 0 && countries.length > 0) {
    return (
      <>
        Spotted so far at <NameList names={shops} />, and drunk in <NameList names={countries} />.
      </>
    );
  }
  if (shops.length > 0) {
    return (
      <>
        Spotted so far at <NameList names={shops} />.
      </>
    );
  }
  return (
    <>
      Drunk so far in <NameList names={countries} />.
    </>
  );
};

/** The page's single biggest object: this product's score, at display scale. */
const VerdictCard = ({ story, ranks, className }: { story: ProductStory; ranks: ProductRank[]; className?: string }) => (
  <StoryCard className={`story-lift relative overflow-hidden p-6 sm:p-7 ${className ?? ""}`}>
    <span aria-hidden className="absolute -right-8 -top-8 opacity-[0.10]" style={{ color: story.tier.color }}>
      <MilkDrop size={200} />
    </span>

    <p className="story-kicker text-story-muted-2">The community verdict</p>

    <div className="relative mt-5">
      <ScoreMark score={story.avgScore} size="xl" />
    </div>

    {/* Where it stands: overall, among its plant, as a barista milk, in its
        flavour. What someone holding the carton in a shop wants to know next.
        Every rated milk takes a place, so one rating gets a word of warning. */}
    {story.count > 0 && ranks.length > 0 && (
      <div className="relative mt-5 border-t border-story-ink/8 pt-4">
        <ol className="flex flex-col gap-0.5">
          {ranks.map((r) => (
            <li key={r.key}>
              <Link
                to={r.href}
                // The board opens scrolled to this milk, briefly lit, so "#8"
                // is something you can see rather than take on trust.
                state={{ focus: story.productId }}
                className="group -mx-2 flex items-baseline gap-2.5 rounded-lg px-2 py-1 text-[0.875rem] text-story-ink-2 no-underline transition-colors hover:bg-story-cream-2"
              >
                <span className="story-num w-11 shrink-0 text-[1.0625rem] font-bold text-story-ink">#{r.rank}</span>
                <span className="min-w-0 group-hover:underline">
                  of {r.total} {r.noun}
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {story.count === 1 && (
          <p className="mt-2 text-[0.75rem] leading-snug text-story-muted-2">
            Based on one rating, so its place can still move a lot.
          </p>
        )}
      </div>
    )}
  </StoryCard>
);

export default ProductDetails;
