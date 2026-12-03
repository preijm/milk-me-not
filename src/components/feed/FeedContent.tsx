import { MilkTestResult } from "@/types/milk-test";
import { Link } from "react-router-dom";
import { ArrowRight, StoryButton, StoryCard } from "@/components/story";
import { FeedGrid } from "./FeedGrid";
import { FeedMobileStream } from "./FeedMobileStream";
import { FeedEmptyState } from "./FeedEmptyState";
import { FeedSkeleton } from "./FeedSkeleton";
import { usePagedCount } from "@/hooks/usePagedCount";

interface FeedContentProps {
  items: MilkTestResult[];
  isLoading: boolean;
  isAuthenticated: boolean;
  variant: "mobile" | "desktop";
}

/** Verdicts revealed per batch — a long feed arrives a screenful at a time. */
const PAGE_SIZE = 9;

/**
 * Where a visitor's feed ends: the latest few verdicts, then this.
 *
 * Signed out, the feed is a sample — nine cards with the names blurred — and
 * the rest of the stream, the names and the comments are what joining gets
 * you. It used to end on "Show 3 more", which offered a stranger more of
 * the sample instead of the reason to sign up.
 */
const JoinPanel = () => (
  <StoryCard className="mt-10 flex flex-col items-start gap-5 bg-story-ink px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
    <div className="max-w-xl">
      <p className="font-display text-[1.35rem] font-bold leading-tight tracking-[-0.02em] text-white">
        That is the latest nine. The rest is for members.
      </p>
      <p className="mt-2 text-[0.9375rem] leading-snug text-white/75">
        Join free to see the whole stream, who rated what, and to add your own.
      </p>
    </div>
    <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
      <Link
        to="/auth"
        state={{ mode: "signup" }}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-[0.9375rem] font-bold text-story-ink no-underline transition-colors hover:bg-story-cream-2"
      >
        Create an account
        <ArrowRight />
      </Link>
      <Link
        to="/auth"
        className="inline-flex items-center justify-center rounded-full border-[1.5px] border-white/30 px-5 py-3 text-[0.9375rem] font-bold text-white no-underline transition-colors hover:bg-white/10"
      >
        Log in
      </Link>
    </div>
  </StoryCard>
);

/**
 * The card stream only. The sell to a signed-out visitor lives in
 * `FeedHero`'s lede, not a second CTA band bolted on here — stacking that
 * band against the footer's own close and the sticky mobile bar was three
 * asks fighting for one screen.
 */
export const FeedContent = ({ items, isLoading, isAuthenticated, variant }: FeedContentProps) => {
  const [visibleCount, setVisibleCount] = usePagedCount(PAGE_SIZE, [items.length]);

  if (isLoading) {
    return <FeedSkeleton variant={variant} />;
  }

  if (items.length === 0) {
    return <FeedEmptyState isAuthenticated={isAuthenticated} />;
  }

  const visibleItems = items.slice(0, visibleCount);
  const remaining = items.length - visibleItems.length;

  return (
    <>
      {variant === "mobile" ? <FeedMobileStream items={visibleItems} /> : <FeedGrid items={visibleItems} />}

      {!isAuthenticated && <JoinPanel />}

      {isAuthenticated && remaining > 0 && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <StoryButton tone="outline" size="md" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
            Show {Math.min(remaining, PAGE_SIZE)} more
          </StoryButton>
          <p className="text-[0.8125rem] font-medium text-story-muted-2">
            {visibleItems.length} of {items.length} shown
          </p>
        </div>
      )}
    </>
  );
};
