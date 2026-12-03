/**
 * Where this carton stands on the scoreboard, and what stands either side.
 *
 * A 9.2 means little on its own. Beside the two products just above it and the
 * two just below, it says whether it is the best you can buy or one of a
 * crowd — and every row is a link, so the page no longer ends at its own list.
 *
 * Barista milks are ranked among barista milks, since that is the comparison
 * someone choosing one for coffee is making; everything else against the
 * whole board. The ranking is the scoreboard's own: best average first, and a
 * product needs `MIN_RATINGS_TO_RANK` ratings to hold a place.
 */
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { ArrowRight, ScoreMark, StoryCard } from "@/components/story";
import { MIN_RATINGS_TO_RANK, useAggregatedResults } from "@/hooks/useAggregatedResults";
import { boardWindow } from "./boardWindow";

const RANKING = { column: "avg_rating", direction: "desc" as const };

export const BoardNeighbours = ({
  productId,
  isBarista,
  className,
}: {
  productId: string;
  isBarista: boolean;
  className?: string;
}) => {
  const { data: results = [] } = useAggregatedResults(RANKING);
  const view = boardWindow(results, productId, isBarista);
  if (!view) return null;

  const boardName = isBarista ? "barista board" : "scoreboard";

  return (
    <StoryCard className={cn("p-5", className)}>
      <p className="story-kicker text-story-muted-2">On the {boardName}</p>
      <p className="mt-2 text-[0.875rem] leading-snug text-story-muted">
        {view.rank
          ? `#${view.rank} of ${view.total} ${isBarista ? "barista milks" : "ranked milks"}.`
          : `Needs ${MIN_RATINGS_TO_RANK} ratings to get a place. The top of the board for now:`}
      </p>

      <ol className="mt-3 flex flex-col gap-1">
        {view.rows.map(({ rank, result, isSelf }) => (
          <li key={result.product_id}>
            <Link
              to={`/product/${result.product_id}`}
              aria-current={isSelf ? "page" : undefined}
              className={cn(
                "grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-2.5 py-2 text-[0.875rem] no-underline transition-colors",
                isSelf ? "bg-story-green-wash font-bold text-story-ink" : "text-story-ink-2 hover:bg-story-cream-2",
              )}
            >
              <span className="story-num font-bold text-story-muted-2">#{rank}</span>
              <span className="min-w-0 leading-snug" translate="no">
                {result.brand_name} {result.product_name}
              </span>
              <ScoreMark score={result.avg_rating} size="sm" showTier={false} />
            </Link>
          </li>
        ))}
      </ol>

      <Link
        to={isBarista ? "/results?barista=true" : "/results"}
        className="mt-3 inline-flex items-center gap-1.5 px-2.5 text-[0.8125rem] font-bold text-story-green-dark no-underline hover:underline"
      >
        See the full {boardName}
        <ArrowRight />
      </Link>
    </StoryCard>
  );
};

export default BoardNeighbours;
