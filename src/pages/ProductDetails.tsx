import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { QuickRateSheet } from "@/components/story/QuickRateSheet";
import { humanizeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { builtProductFor } from "@/lib/builtHead";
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
import { useProductStory, type ProductStory, type PriceQualityBin } from "@/components/product/useProductStory";
import { ScoreDistribution } from "@/components/product/ScoreDistribution";
import { RatingsFeed } from "@/components/product/RatingsFeed";

const BackToRatings = () => <BackLink to="/results">All ratings</BackLink>;

/**
 * Below this many ratings the tier histogram and the price breakdown are left
 * out: they would be a few single bars repeating the list right under them.
 */
const SPREAD_MIN = 5;

const ProductDetails = () => {
  const { productId } = useParams<{ productId: string }>();
  const { story, isLoading, notFound } = useProductStory(productId);
  const cta = useRateCta();
  const [quickRateOpen, setQuickRateOpen] = useState(false);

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
  //
  // It names the product when the served file did, because Googlebot's snapshot
  // can land here, and a skeleton that says nothing makes every product page
  // the same page. See src/lib/builtHead.ts.
  if (isLoading || !story) {
    const path = `/product/${productId ?? ""}`;
    const built = builtProductFor(path);
    return (
      <StoryLayout>
        <Seo
          title={built?.title ?? "Loading — Milk Me Not"}
          description={built?.description ?? "Community reviews and ratings of plant-based milk products."}
          path={path}
          noindex={!isLoading}
        />
        <Band ground="cream" size="hero" className="pt-6 sm:pt-10">
          {built && (
            <>
              <Display as="h1" size="xl" className="text-story-ink">
                {built.name}
              </Display>
              <Lede className="mt-4">{built.description}</Lede>
            </>
          )}
          <div className="animate-pulse">
            {!built && (
              <>
                <div className="h-3 w-40 rounded-full bg-story-ink/10" />
                <div className="mt-6 h-14 w-4/5 max-w-xl rounded-2xl bg-story-ink/10 sm:h-16" />
                <div className="mt-4 h-14 w-3/5 max-w-lg rounded-2xl bg-story-ink/10 sm:h-16" />
              </>
            )}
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
                className="min-w-0 text-[0.9375rem] font-bold uppercase tracking-[0.08em] text-story-ink-2 group-hover:underline"
                translate="no"
              >
                {story.brandName}
              </p>
            </Link>

            <Display as="h1" size="xl" className="mt-4 text-story-ink">
              {story.productName}
            </Display>

            {chips.length > 0 && (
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
              </ul>
            )}

            {story.count === 0 && (
              <Lede className="mt-5 max-w-lg">Nobody has rated this one yet. Yours would be the first.</Lede>
            )}

            {/* Phones get the score directly under the name, full width —
                this page's entire job is selling this one number. */}
            <VerdictCard story={story} className="mt-6 lg:hidden" />

            <StoryButton onClick={onRateClick} className="mt-6 w-full sm:w-auto">
              Rate this one yourself
              <ArrowRight />
            </StoryButton>
          </div>

          <VerdictCard story={story} className="hidden lg:block" />
        </div>
      </Band>

      <PageEdge into="paper" />

      {/* ── The ratings ──────────────────────────────────────────────── */}
      {/* One band, where there used to be two: the spread ("Where the votes
          actually landed") and the list ("Every rating, unfiltered"). With two
          ratings a five-tier histogram and a price breakdown are two bars and
          two ones — a large panel restating the list beneath it. So the spread
          appears only once there are enough ratings for a shape, and below
          that the list speaks for itself; each row carries its own price call,
          and the verdict card above carries the most common one. */}
      <Band ground="paper" size="md" className="pt-6 sm:pt-8 lg:pt-10">
        <SectionHead
          title={story.count > 0 ? "Every rating, unfiltered" : "No ratings yet"}
          size="md"
          lede={
            story.count === 0
              ? undefined
              : story.isAuthed
                ? "Real scores from real tests, each one from somebody who drank it."
                : "The score above is open to everyone. The ratings behind it are for members."
          }
        />

        {story.count >= SPREAD_MIN && (
          <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-8">
            <StoryCard className="p-5 sm:p-7">
              <p className="story-kicker mb-5 text-story-muted-2">Where the votes landed</p>
              <ScoreDistribution bins={story.histogram} max={story.histogramMax} />
            </StoryCard>

            <PriceQualityPanel bins={story.priceQuality} top={story.topPriceQuality} />
          </div>
        )}

        {story.count > 0 ? (
          <StoryCard className="mt-6 p-5 sm:p-7">
            <RatingsFeed ratings={story.ratings} isAuthed={story.isAuthed} onSignIn={cta.go} />
          </StoryCard>
        ) : (
          <StoryCard className="mt-6 flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <p className="max-w-md text-[0.9375rem] text-story-muted">
              No scores yet for {story.brandName} {story.productName}.
            </p>
            <StoryButton onClick={onRateClick} size="md" className="shrink-0">
              Be the first to rate it
              <ArrowRight />
            </StoryButton>
          </StoryCard>
        )}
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

/** The page's single biggest object: this product's score, at display scale. */
const VerdictCard = ({ story, className }: { story: ProductStory; className?: string }) => (
  <StoryCard className={`story-lift relative overflow-hidden p-6 sm:p-7 ${className ?? ""}`}>
    <span aria-hidden className="absolute -right-8 -top-8 opacity-[0.10]" style={{ color: story.tier.color }}>
      <MilkDrop size={200} />
    </span>

    <p className="story-kicker text-story-muted-2">The community verdict</p>

    <div className="relative mt-5">
      <ScoreMark score={story.avgScore} size="xl" />
    </div>

    <p className="relative mt-3 max-w-xs text-[0.9375rem] leading-snug text-story-muted">{story.tier.blurb}</p>

    <div className="relative mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-story-ink/8 pt-4">
      <span className="text-[0.8125rem] font-bold text-story-ink">
        {story.count > 0 ? `${story.count} ${story.count === 1 ? "rating" : "ratings"}` : "No ratings yet"}
      </span>
      {story.topPriceQuality && (
        <span
          className="rounded-full px-2.5 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.06em]"
          style={{ backgroundColor: story.topPriceQuality.light, color: story.topPriceQuality.ink }}
        >
          {story.topPriceQuality.label}
        </span>
      )}
    </div>
  </StoryCard>
);

/** Price-to-quality, tracked separately from taste — a fair-priced Gem reads
    differently from an overpriced one, even at the same score. */
const PriceQualityPanel = ({ bins, top }: { bins: PriceQualityBin[]; top: PriceQualityBin | null }) => (
  <StoryCard className="flex flex-col p-5 sm:p-7">
    <p className="story-kicker text-story-muted-2">Price vs. quality</p>
    {top ? (
      <>
        <p className="story-serif mt-4 text-[1.5rem] font-bold" style={{ color: top.ink }}>
          {top.label}
        </p>
        <p className="mt-1 text-[0.875rem] text-story-muted">
          The most common call from people who priced this one.
        </p>
        <ul className="mt-6 flex flex-col gap-2.5">
          {bins.map((b) => (
            <li key={b.key} className="flex items-center justify-between gap-3 text-[0.875rem]">
              <span className="font-medium" style={{ color: b.ink }}>
                {b.label}
              </span>
              <span className="story-num text-story-muted-2">{b.count}</span>
            </li>
          ))}
        </ul>
      </>
    ) : (
      <p className="mt-4 text-[0.9375rem] text-story-muted">Nobody has rated the price on this one yet.</p>
    )}
  </StoryCard>
);

export default ProductDetails;
