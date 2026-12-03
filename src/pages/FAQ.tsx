import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { STATIC_SEO } from "@/lib/staticSeo";
import {
  ArrowRight,
  Band,
  CrestDivider,
  Display,
  Kicker,
  Lede,
  MilkDrop,
  ScoreMark,
  SectionHead,
  StoryCard,
  StoryLayout,
  getPriceQuality,
} from "@/components/story";
import { useStoryHome } from "@/components/home/useStoryHome";
import { FAQSection } from "@/components/contact/FAQSection";
import { ScoreScale } from "@/components/faq/ScoreScale";

/** Practical, click-to-expand questions — the trust-building ones live in the page body instead. */
const supportItems = [
  {
    question: "How do I add my own rating?",
    answer:
      'Sign up, then hit "Rate" from anywhere on the site. It takes about ninety seconds: a score, how it behaved in coffee if that matters to you, and an optional note. No photo required.',
  },
  {
    question: "Can I suggest a brand or product that's missing?",
    answer:
      "Yes — when you add a rating you can create the brand and product on the spot if they're not already in the catalogue. Most of what's here started exactly that way.",
  },
  {
    question: "Can I edit or delete a rating I made?",
    answer:
      "Any time, from your profile. It's your verdict; you keep control of it, and the product's average updates the moment you change it.",
  },
  {
    question: "Is any of this free?",
    answer:
      "All of it. Browsing, rating, the leaderboard, everything. There is no paid tier, because there is nothing to sell you — see the pledge above.",
  },
];

/** Structured data mirrors what's actually visible on the page — the trust answers above the fold, the practical ones in the accordion. */
const faqSchemaItems = [
  {
    question: "How are Milk Me Not ratings calculated?",
    answer:
      "Every product's score is the average of every 0–10 rating the community has left for it, from people who drank the actual carton. The average then lands in one of five named tiers, from Waste to Gem.",
  },
  {
    question: "Who is allowed to rate a product?",
    answer: "Anyone with an account. Nobody can buy a rating, a badge, or a better spot on the leaderboard.",
  },
  {
    question: "Does price affect a product's score?",
    answer:
      "No — taste score and price-to-quality are tracked as two separate numbers, so a great-tasting but expensive carton is never confused with an equally great-tasting bargain.",
  },
  {
    question: "Has a brand ever paid Milk Me Not for a rating or placement?",
    answer: "No. If that ever changes, it will be disclosed on this page before it appears anywhere else on the site.",
  },
  ...supportItems,
];

const n = (v: number) => v.toLocaleString("en");

const FAQ = () => {
  const { data } = useStoryHome();

  const overpriced = getPriceQuality("pricey");
  const bargain = getPriceQuality("great value");

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqSchemaItems.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <StoryLayout>
      <Seo
        {...STATIC_SEO["/faq"]}
        path="/faq"
        jsonLd={faqJsonLd}
      />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      {/* A full opening, like About's: this page tells a story too, and the
          short PageHead made it look like a lookup page. It also carries what
          the "One drink, one honest number" band used to say over three
          paragraphs, four bullets and a stats card: the score is the plain
          average of people who drank it, and here is how many of them. Price
          and the pledge have their own bands below, so they are not repeated. */}
      <Band ground="cream" size="hero">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
          <div>
            <Kicker>How this works</Kicker>
            <Display as="h1" size="hero" className="mt-5">
              The score is
              <br />
              <span className="text-story-green">not a vibe.</span>
            </Display>
            <Lede className="mt-6 max-w-136">
              Every score is the plain average of what people gave the carton after drinking it. No editors, no
              algorithm, no brand in the room.
            </Lede>
            {!!data?.totalRatings && (
              <p className="mt-6 max-w-136 text-[1.0625rem] leading-snug text-story-ink-2">
                So far: <strong className="story-num text-story-ink">{n(data.totalRatings)} ratings</strong> of{" "}
                <strong className="story-num text-story-ink">{n(data.products)} milks</strong> from{" "}
                <strong className="story-num text-story-ink">{n(data.brands)} brands</strong>.
              </p>
            )}
            <Link
              to="/results"
              className="mt-7 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-story-green-dark no-underline hover:underline"
            >
              See the scoreboard
              <ArrowRight />
            </Link>
          </div>

          {/* What one rating is, drawn as one: the homepage's green disc and
              drop with an example card over it. */}
          <div className="relative hidden lg:block lg:min-h-96">
            <div aria-hidden className="absolute -right-4 top-0 h-88 w-88 rounded-full bg-story-green" />
            <div aria-hidden className="pointer-events-none absolute right-10 top-10 text-story-green-light">
              <MilkDrop size={150} variant="solid" />
            </div>
            <StoryCard className="story-lift absolute bottom-0 left-0 w-80 p-7">
              <p className="story-kicker text-story-muted-2">One rating, for example</p>
              <ScoreMark score={8.4} size="lg" className="mt-4" />
              <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-t border-story-ink/8 pt-4 text-[0.875rem]">
                <dt className="text-story-muted">Drank it</dt>
                <dd className="font-bold text-story-ink">In coffee</dd>
                <dt className="text-story-muted">Price for what you get</dt>
                <dd className="font-bold text-story-ink">Fair price</dd>
              </dl>
            </StoryCard>
          </div>
        </div>
      </Band>

      <div className="text-story-amber-light">
        <CrestDivider className="block h-12 w-full sm:h-20" />
      </div>

      {/* ── The scale ────────────────────────────────────────────────── */}
      <Band ground="amber" size="lg">
        <SectionHead
          title="Zero to ten, five words, no math"
          lede="Every rating lands on this line. Read the number, then the word under it."
        />
        <ScoreScale />
        <p className="mt-8 max-w-2xl text-[0.9375rem] leading-relaxed text-story-ink/70">
          The tier is exact, not a rounding: 7.9 is Good, 8.0 is Gem. Nothing in between gets softened for a brand
          that's close.
        </p>
      </Band>

      {/* ── Price vs. quality ────────────────────────────────────────── */}
      <Band ground="sky" size="lg">
        <SectionHead
          kicker="Score vs. price"
          title="A 9.2 is not always a 9.2"
          lede="Two cartons can taste equally good and cost very different amounts. Taste and price are rated separately and never blended into one number."
        />

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <StoryCard className="p-7 sm:p-8">
            <p className="text-sm font-medium text-story-muted">Barista-blend oat, name brand</p>
            <div className="mt-4 flex items-end justify-between">
              <ScoreMark score={9.2} size="lg" showTier={false} />
              {overpriced && (
                <span
                  className="rounded-full px-3.5 py-1.5 text-[0.8125rem] font-bold"
                  style={{ backgroundColor: overpriced.light, color: overpriced.ink }}
                >
                  €4.20 · {overpriced.label}
                </span>
              )}
            </div>
            <p className="mt-5 border-t border-story-ink/8 pt-5 text-[0.9375rem] leading-relaxed text-story-muted">
              Tastes like a 9.2. Costs like it knows it.
            </p>
          </StoryCard>

          <StoryCard className="p-7 sm:p-8">
            <p className="text-sm font-medium text-story-muted">Supermarket own-brand oat</p>
            <div className="mt-4 flex items-end justify-between">
              <ScoreMark score={9.2} size="lg" showTier={false} />
              {bargain && (
                <span
                  className="rounded-full px-3.5 py-1.5 text-[0.8125rem] font-bold"
                  style={{ backgroundColor: bargain.light, color: bargain.ink }}
                >
                  €1.49 · {bargain.label}
                </span>
              )}
            </div>
            <p className="mt-5 border-t border-story-ink/8 pt-5 text-[0.9375rem] leading-relaxed text-story-muted">
              Tastes exactly like a 9.2. Costs a third of the price.
            </p>
          </StoryCard>
        </div>
      </Band>

      {/* ── The pledge ───────────────────────────────────────────────── */}
      <Band ground="feature" size="lg">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-14 hidden text-story-green lg:block">
          <MilkDrop size={280} variant="solid" />
        </div>

        <div className="relative max-w-2xl">
          <Kicker>The pledge</Kicker>
          <Display size="xl" className="mt-5 text-story-feature-ink">
            If a brand ever pays us,
            <br />
            <span className="text-story-feature-display">it says so right here first.</span>
          </Display>
          <p className="mt-5 text-[1.0625rem] leading-relaxed text-story-feature-text">
            No sponsored placements, no affiliate links, and no brand has ever bought a point or a spot on the
            scoreboard. If that ever changes, you'll read it in this paragraph before anywhere else.
          </p>
          <Link
            to="/about"
            className="relative mt-7 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-story-feature-accent no-underline hover:underline"
          >
            Meet the people who started this
            <ArrowRight />
          </Link>
        </div>
      </Band>

      {/* ── Everything else ──────────────────────────────────────────── */}
      {/* Paper, not cream-2: the pledge above and the footer below are both on
          the cream-2 feature ground, and three in a row read as one slab. */}
      <Band ground="paper" size="lg">
        <SectionHead title="Everything else, answered" />
        <div className="mt-10">
          <FAQSection title="Practical questions" items={supportItems} />
        </div>
        <p className="mt-6 text-[0.9375rem] text-story-muted">
          Didn't find it?{" "}
          <Link to="/contact" className="font-bold text-story-green-dark no-underline hover:underline">
            Write to an actual person
          </Link>
          .
        </p>
      </Band>
    </StoryLayout>
  );
};

export default FAQ;
