import { cn } from "@/lib/utils";
import { MIN_RATINGS_TO_RANK } from "@/hooks/useAggregatedResults";

/**
 * Where the ranking stops and the single ratings start.
 *
 * Everything below this line has been rated by one person. It is still listed,
 * best score first, but it holds no position until somebody else agrees.
 */
export const UnrankedDivider = ({ className }: { className?: string }) => (
  <div className={cn("text-[0.8125rem] font-medium text-story-muted", className)}>
    <p className="story-kicker text-story-muted-2">Rated once, not ranked yet</p>
    <p className="mt-1">
      A product joins the ranking when {MIN_RATINGS_TO_RANK} people have rated it. These are waiting for a second
      opinion.
    </p>
  </div>
);
