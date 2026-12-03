/**
 * The individual ratings behind the score — for members. A signed-out reader
 * gets `MembersOnly` in their place; see the note there.
 */
import { formatDistanceToNowStrict } from "date-fns";
import { humanizeLabel } from "@/lib/labels";
import { ArrowRight, ScoreMark, StoryButton } from "@/components/story";
import { resolvePriceQuality } from "./useProductStory";
import type { MilkTestResult } from "@/types/milk-test";

const ROW_LIMIT = 8;

/** A handful of seeded rows carry an epoch placeholder instead of a real
    timestamp — "57 years ago" reads as broken, not old, so treat anything
    before the site existed as "no date on file" rather than show it. */
const EARLIEST_PLAUSIBLE = new Date("2020-01-01").getTime();

const relativeDate = (iso: string | null | undefined) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime()) || date.getTime() < EARLIEST_PLAUSIBLE) return null;
  try {
    return `${formatDistanceToNowStrict(date)} ago`;
  } catch {
    return null;
  }
};

const RatingRow = ({ test, isAuthed }: { test: MilkTestResult; isAuthed: boolean }) => {
  const pq = resolvePriceQuality(test.price_quality_ratio);
  const note = test.notes?.trim();
  const when = relativeDate(test.created_at);

  return (
    <li className="flex flex-col gap-2.5 border-t border-story-ink/8 py-4 first:border-t-0 sm:py-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] font-medium text-story-muted-2">
          {isAuthed && test.username && (
            <span className="font-bold text-story-ink">{test.username}</span>
          )}
          {test.drink_preference && <span>{humanizeLabel(test.drink_preference)}</span>}
          {pq && (
            <span className="rounded-full px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-[0.06em]" style={{ backgroundColor: pq.light, color: pq.ink }}>
              {pq.label}
            </span>
          )}
          {when && <span>{when}</span>}
        </div>
        <ScoreMark score={test.rating} size="sm" showTier={false} className="shrink-0" />
      </div>
      {isAuthed && note && (
        <p className="story-serif text-[0.9375rem] italic leading-snug text-story-ink-2">&ldquo;{note}&rdquo;</p>
      )}
    </li>
  );
};

/**
 * What a signed-out reader gets instead of the list.
 *
 * The rule is: the community score is public, the individual ratings are for
 * members. This used to show a visitor every row minus the name and note —
 * "Cold, fair price, 1 year ago, 9.5" — under a banner saying names and notes
 * were members-only, which was neither the score nor the rating. Now the
 * score, the tier spread and the price verdict above stay open, and this says
 * how many ratings there are and what it takes to read them.
 */
const MembersOnly = ({ count, onGo }: { count: number; onGo: () => void }) => (
  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
    <div className="max-w-xl">
      <p className="story-kicker text-story-muted-2">Members only</p>
      <p className="mt-2 font-display text-[1.25rem] font-bold leading-tight tracking-[-0.02em] text-story-ink">
        {count === 1 ? "One rating" : `${count} ratings`} behind this score.
      </p>
      <p className="mt-1.5 text-[0.9375rem] leading-snug text-story-muted">
        Log in or join free to read each one: who rated it, how they drank it, and what they wrote.
      </p>
    </div>
    <StoryButton onClick={onGo} size="md" className="w-full shrink-0 sm:w-auto">
      Log in to read them
      <ArrowRight />
    </StoryButton>
  </div>
);

export const RatingsFeed = ({
  ratings,
  isAuthed,
  onSignIn,
}: {
  ratings: MilkTestResult[];
  isAuthed: boolean;
  onSignIn: () => void;
}) => {
  const shown = ratings.slice(0, ROW_LIMIT);
  const remaining = ratings.length - shown.length;

  if (!isAuthed && ratings.length > 0) return <MembersOnly count={ratings.length} onGo={onSignIn} />;

  if (shown.length === 0) {
    return (
      <p className="text-[0.9375rem] text-story-muted">No individual ratings on file yet — be the first.</p>
    );
  }

  return (
    <div>
      <ol className="flex flex-col">
        {shown.map((test, i) => (
          <RatingRow key={test.id || i} test={test} isAuthed={isAuthed} />
        ))}
      </ol>
      {remaining > 0 && (
        <p className="mt-5 text-[0.8125rem] font-medium text-story-muted-2">
          + {remaining} more rating{remaining === 1 ? "" : "s"} on file.
        </p>
      )}
    </div>
  );
};

export default RatingsFeed;
