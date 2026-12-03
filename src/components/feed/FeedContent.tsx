import { MilkTestResult } from "@/types/milk-test";
import { ArrowRight, Display, DropList, Kicker, StoryButton, StoryCard, StoryLinkButton } from "@/components/story";
import { useStoryHome } from "@/components/home/useStoryHome";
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
 * Where a visitor's feed ends: the latest nine, fading out, then this.
 *
 * Signed out, the feed is a sample — nine cards with the names blurred — and
 * the rest of the stream, the names and the comments are what joining gets
 * you. The panel says that in the site's own light card and green button,
 * with the real size of what is behind it; the fade above it shows the
 * stream carries on rather than stopping.
 */
const JoinPanel = ({ shown }: { shown: number }) => {
  const { data } = useStoryHome();
  const total = data?.totalRatings;
  return (
    <div className="relative">
      {/* The stream does not end here; it fades into the panel. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-40 bg-linear-to-b from-story-paper/0 to-story-paper"
      />
      <StoryCard className="story-lift relative mt-2 grid gap-7 p-6 sm:p-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
        <div>
          <Kicker>Members see the rest</Kicker>
          <Display as="h2" size="md" className="mt-3 text-story-ink">
            {total && total > shown ? `That was ${shown} of ${total} ratings.` : `That was the newest ${shown}.`}
          </Display>
          <p className="mt-3 max-w-md text-[0.9375rem] leading-relaxed text-story-muted">
            Joining is free. Members read the feed with names, and every rating behind a product's score.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          <DropList
            items={[
              "More of the feed, and who wrote each verdict",
              "Every rating behind a product's score",
              "Your own ratings, likes and comments",
            ]}
          />
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <StoryLinkButton to="/auth" state={{ mode: "signup" }} size="md" className="w-full sm:w-auto">
              Join free
              <ArrowRight />
            </StoryLinkButton>
            <StoryLinkButton to="/auth" tone="outline" size="md" className="w-full sm:w-auto">
              Log in
            </StoryLinkButton>
          </div>
        </div>
      </StoryCard>
    </div>
  );
};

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

      {!isAuthenticated && <JoinPanel shown={visibleItems.length} />}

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
