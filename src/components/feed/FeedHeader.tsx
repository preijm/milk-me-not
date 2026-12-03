import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { UserMark } from "@/components/story/UserMark";

interface FeedHeaderProps {
  username?: string;
  createdAt: string;
  blurred?: boolean;
  className?: string;
}

/**
 * The verdict card's byline: who tasted it and when.
 *
 * It used to end with the score again, in tier colour, which put the same
 * number twice on one card — once at display size in the top-left and once
 * here. The docstring already argued the score "runs large at the top of the
 * card"; the figure beneath it disagreed.
 */
export const FeedHeader = ({ username, createdAt, blurred, className }: FeedHeaderProps) => {
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: true }).replace("about ", "");

  return (
    // One flex, not two. This used to be a `flex items-center gap-3` wrapping a
    // `flex min-w-0 flex-1 items-center gap-2.5` — the same declaration twice,
    // with only the inner gap doing anything.
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <UserMark name={username} className="h-9 w-9 text-sm" />
      <div className="flex min-w-0 flex-col">
        <span
          className={cn("truncate text-sm font-bold text-story-ink", blurred && "select-none blur-xs")}
          translate="no"
          aria-hidden={blurred || undefined}
        >
          {username}
        </span>
        {blurred && <span className="sr-only">Name visible to members</span>}
        <span className="text-[0.75rem] font-medium text-story-muted-2">{timeAgo}</span>
      </div>
    </div>
  );
};
