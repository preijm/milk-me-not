import { Band, Display, Kicker, Lede, MilkDrop, SCORE_TIERS, StatFigure } from "@/components/story";
import { MemberPageHead } from "@/components/story/MemberPageHead";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { formatCount, type CatalogueStats } from "./resultsStats";

type ResultsHeroProps = {
  stats: CatalogueStats;
  isLoading: boolean;
  /** Shown beside a member's page title on a phone — the view switcher. */
  memberTrailing?: React.ReactNode;
};

/**
 * Opens the scoreboard as a real editorial band: what the catalogue is,
 * how big it is, and what the score scale means, before a single row of
 * data appears.
 */
/**
 * The key to the word on every row below — Gem, Good, Fair, Poor, Waste. This
 * is reference, not pitch, so a member keeps it even though the hero around it
 * goes away on a phone.
 *
 * Wraps rather than scrolls. As a hidden-scrollbar rail it clipped mid-pill at
 * the viewport edge with no affordance, which reads as a broken layout rather
 * than something you can swipe. Five short pills fit two rows on a phone.
 */
const ScoreLegend = ({ className }: { className?: string }) => (
  <div className={cn("relative flex flex-wrap gap-2", className)}>
    {SCORE_TIERS.map((tier) => (
      <div
        key={tier.key}
        className="flex shrink-0 items-center gap-2 rounded-full py-2 pl-2.5 pr-3.5"
        style={{ backgroundColor: tier.light }}
      >
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: tier.color }} />
        <span className="text-[0.75rem] font-bold" style={{ color: tier.ink }}>
          {tier.name}
        </span>
        <span className="text-[0.75rem] font-medium" style={{ color: tier.ink, opacity: 0.6 }}>
          {tier.min.toFixed(0)}–{tier.key === "gem" ? "10" : tier.max.toFixed(0)}
        </span>
      </div>
    ))}
  </div>
);

export const ResultsHero = ({ stats, isLoading, memberTrailing }: ResultsHeroProps) => {
  const { user } = useAuth();
  const figures = [
    { value: isLoading ? "—" : formatCount(stats.products), label: "Products scored" },
    { value: isLoading ? "—" : formatCount(stats.ratings), label: "Honest ratings" },
    { value: isLoading ? "—" : formatCount(stats.brands), label: "Brands covered" },
  ];

  return (
    <>
      {/* A member on a phone gets the page name and nothing else.
          The legend used to come with it, on the argument that it is the key
          to the word on every row below and therefore reference rather than
          pitch. On a phone it was two rows of pills — about 90px of chrome
          between the heading and the first product, on the page a member opens
          to look things up. The tiers run Waste to Gem in one direction, each
          row shows its number beside its word, and a member has seen the scale
          before. A first-time visitor still gets it: their phone shows the
          full hero below, legend included.
          No count line under the title either: the toolbar's "234 of 234
          products" says the same a few rows down. */}
      {user && (
        <MemberPageHead
          kicker="The full catalogue"
          title="Every plant milk"
          trailing={memberTrailing}
          className="lg:hidden"
        />
      )}

    <Band ground="cream" size="md" className={cn("pb-8 pt-6 sm:pb-16 sm:pt-10", user && "hidden lg:block")}>
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-14 hidden lg:block">
        <div className="relative h-64 w-64 overflow-hidden rounded-full bg-story-green">
          <span className="absolute right-3 top-7 text-story-green-light">
            <MilkDrop size={150} variant="solid" />
          </span>
        </div>
      </div>

      <div className="relative max-w-2xl">
        <Kicker>The full catalogue</Kicker>
        <Display as="h1" size="xl" className="mt-4 text-story-ink">
          Every plant milk
          <br />
          anyone bothered to score.
        </Display>
        <Lede className="mt-5">
          {isLoading
            ? "Loading the shelf…"
            : `${formatCount(stats.products)} products, ${formatCount(stats.ratings)} ratings, ${formatCount(stats.brands)} brands — ranked by taste, coffee performance and price. No brand has ever bought a place on this list.`}
        </Lede>
      </div>

      <dl className="relative mt-9 hidden max-w-lg sm:grid grid-cols-3 gap-6 border-t border-story-ink/8 pt-7">
        {figures.map((f) => (
          <StatFigure key={f.label} value={f.value} label={f.label} />
        ))}
      </dl>

      <ScoreLegend className="mt-9" />
    </Band>
    </>
  );
};
