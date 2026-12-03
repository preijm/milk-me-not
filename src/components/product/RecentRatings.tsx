/**
 * A product's ratings as photo tiles, each opening its full story.
 *
 * The page used to give a signed-in reader a plain list and a signed-out one a
 * "members only" box, while the feed showed that same visitor every note and
 * photo with the name blurred. The rule is the feed's now, here too: everything
 * but the name is public.
 *
 * A tile is the glance — the photo, so you can see it was the same carton, the
 * score and one line of the note. The dialog is the rest: who, how they drank
 * it, where they bought it, the price call when they gave one, and the likes
 * and comments the feed card carries.
 */
import { useState } from "react";
import { formatDistanceToNowStrict, format } from "date-fns";
import { humanizeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { pictureUrl, thumbnailPath } from "@/lib/imageCompression";
import { ArrowRight, ScoreMark, StoryButton, StoryDialog, getTier } from "@/components/story";
import { FeedImage } from "@/components/feed/FeedImage";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { FeedEngagement } from "@/components/feed/FeedEngagement";
import { FeedComments } from "@/components/feed/FeedComments";
import { useFeedItemState } from "@/components/feed/useFeedItemState";
import { resolvePriceQuality } from "./useProductStory";
import type { MilkTestResult } from "@/types/milk-test";

/** Two rows of four on a laptop; the rest wait behind "Show all". */
export const TILE_LIMIT = 8;

/** What the byline says when the name is withheld — the feed's words. */
const HIDDEN_NAME = "Milk Me Not member";

/** A handful of seeded rows carry an epoch placeholder instead of a real
    timestamp. "57 years ago" reads as broken, not old. */
const EARLIEST_PLAUSIBLE = new Date("2020-01-01").getTime();

const validDate = (iso: string | null | undefined) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) || date.getTime() < EARLIEST_PLAUSIBLE ? null : date;
};

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

const countryName = (code: string | null | undefined) => {
  if (!code) return null;
  try {
    return regionNames?.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

const nameOf = (test: MilkTestResult) => (test.nameHidden ? HIDDEN_NAME : test.username || "Anonymous");

/** The tile's photo: the thumbnail, then the original, then nothing. */
const TilePhoto = ({ test }: { test: MilkTestResult }) => {
  const path = test.picture_path;
  const [src, setSrc] = useState(path ? pictureUrl(thumbnailPath(path)) : null);
  const [failed, setFailed] = useState(false);
  const tier = getTier(test.rating);

  if (!path || !src || failed) {
    // No photo: the score fills the frame, in its tier's tint, so the grid
    // stays a grid and the number is still the first thing you read.
    return (
      <span
        className="flex aspect-square w-full items-center justify-center"
        style={{ backgroundColor: tier.light }}
        aria-hidden
      >
        <span className="story-num text-[2.25rem] font-bold" style={{ color: tier.ink }}>
          {test.rating.toFixed(1)}
        </span>
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      onError={() => {
        const full = pictureUrl(path);
        if (src !== full) setSrc(full);
        else setFailed(true);
      }}
    />
  );
};

const RatingTile = ({ test, onOpen }: { test: MilkTestResult; onOpen: () => void }) => {
  const date = validDate(test.created_at);
  const note = test.notes?.trim();
  const drink = test.drink_preference ? humanizeLabel(test.drink_preference) : null;
  const meta = [drink, date && `${formatDistanceToNowStrict(date)} ago`].filter(Boolean).join(" · ");

  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open the ${test.rating.toFixed(1)} rating${test.nameHidden ? "" : ` by ${nameOf(test)}`}`}
        className="story-hairline group flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white text-left transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(27,36,33,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-story-green focus-visible:ring-offset-2 motion-reduce:transition-none"
      >
        <span className="block overflow-hidden">
          <TilePhoto test={test} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5 px-3 pb-3 pt-2.5">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={cn("truncate text-[0.8125rem] font-bold text-story-ink", test.nameHidden && "select-none blur-xs")}
              translate="no"
              aria-hidden
            >
              {test.nameHidden ? "Member" : nameOf(test)}
            </span>
            <ScoreMark score={test.rating} size="sm" showTier={false} className="shrink-0" />
          </span>
          {meta && <span className="truncate text-[0.75rem] font-medium text-story-muted-2">{meta}</span>}
          {note && (
            <span className="story-serif mt-0.5 truncate text-[0.8125rem] italic text-story-ink-2">&ldquo;{note}&rdquo;</span>
          )}
        </span>
      </button>
    </li>
  );
};

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <>
    <dt className="text-story-muted">{label}</dt>
    <dd className="min-w-0 font-bold text-story-ink">{children}</dd>
  </>
);

/**
 * Everything about one rating. Mounted only while open, so a page of tiles
 * does not ask for every rating's likes and comments up front.
 */
const RatingDetail = ({ test }: { test: MilkTestResult }) => {
  const {
    user,
    isOwnPost,
    likes,
    comments,
    isLiked,
    showComments,
    setShowComments,
    likeMutation,
    commentMutation,
    handleLike,
    handleComment,
    handleEdit,
  } = useFeedItemState(test);

  const date = validDate(test.created_at);
  const note = test.notes?.trim();
  const pq = resolvePriceQuality(test.price_quality_ratio);
  const shop = test.shop_name?.trim() || test.shop?.trim();
  const country = countryName(test.shop_country_code ?? test.country_code);
  const boughtAt = [shop, country].filter(Boolean).join(", ");

  return (
    <div className="flex flex-col gap-5">
      {test.picture_path && (
        <FeedImage
          picturePath={test.picture_path}
          brandName={test.brand_name ?? "Unknown brand"}
          productName={test.product_name ?? "Unknown product"}
          className="rounded-xl"
        />
      )}

      <div className="flex items-center justify-between gap-4 pr-8">
        <FeedHeader
          username={nameOf(test)}
          createdAt={date ? test.created_at : new Date().toISOString()}
          blurred={test.nameHidden}
          className="min-w-0 flex-1"
        />
        <ScoreMark score={test.rating} size="lg" className="shrink-0 justify-end" />
      </div>

      {note && (
        <p className="story-serif rounded-xl bg-story-cream px-4 py-3 text-[0.9375rem] italic leading-relaxed text-story-ink-2">
          &ldquo;{note}&rdquo;
        </p>
      )}

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-[0.875rem]">
        {test.drink_preference && <Fact label="How they drank it">{humanizeLabel(test.drink_preference)}</Fact>}
        {boughtAt && <Fact label="Bought at">{boughtAt}</Fact>}
        {pq && (
          <Fact label="Price for what you get">
            <span
              className="rounded-full px-2.5 py-0.5 text-[0.6875rem] font-bold uppercase tracking-[0.06em]"
              style={{ backgroundColor: pq.light, color: pq.ink }}
            >
              {pq.label}
            </span>
          </Fact>
        )}
        {date && <Fact label="Rated on">{format(date, "d MMMM yyyy")}</Fact>}
      </dl>

      <FeedEngagement
        likes={likes}
        commentsCount={comments.length}
        isLiked={isLiked}
        isOwnPost={isOwnPost}
        readOnly={!user}
        isLikePending={likeMutation.isPending}
        showComments={showComments}
        onLike={handleLike}
        onToggleComments={() => setShowComments(!showComments)}
        onEdit={handleEdit}
      />

      {showComments && (
        <FeedComments
          comments={comments}
          userEmail={user?.email}
          isCommentPending={commentMutation.isPending}
          onAddComment={handleComment}
        />
      )}
    </div>
  );
};

export const RecentRatings = ({
  ratings,
  isAuthed,
  onJoin,
}: {
  ratings: MilkTestResult[];
  isAuthed: boolean;
  onJoin: () => void;
}) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Rows without an id are the built page's scores-only first draw: nothing to
  // open, and the database's rows replace them in a moment.
  const scored = ratings.filter((r) => !!r.id && typeof r.rating === "number");
  const shown = showAll ? scored : scored.slice(0, TILE_LIMIT);
  const open = scored.find((r) => r.id === openId) ?? null;

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {shown.map((test) => (
          <RatingTile key={test.id} test={test} onOpen={() => setOpenId(test.id)} />
        ))}
      </ul>

      {scored.length > shown.length && (
        <StoryButton tone="outline" size="md" onClick={() => setShowAll(true)} className="mt-5">
          Show all {scored.length} ratings
        </StoryButton>
      )}

      {!isAuthed && (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-2xl border-[1.5px] border-dashed border-story-ink/15 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-story-ink">See who rated it, and like or comment</p>
            <p className="mt-0.5 text-[0.875rem] text-story-muted">A free account, the same one the feed uses.</p>
          </div>
          <StoryButton onClick={onJoin} size="md" className="w-full shrink-0 sm:w-auto">
            Join free
            <ArrowRight />
          </StoryButton>
        </div>
      )}

      <StoryDialog
        open={!!open}
        onOpenChange={(next) => !next && setOpenId(null)}
        title={open ? `A ${open.rating.toFixed(1)} for ${open.brand_name ?? ""} ${open.product_name ?? ""}` : "A rating"}
        hideHeader
        size="md"
      >
        {open && <RatingDetail key={open.id} test={open} />}
      </StoryDialog>
    </div>
  );
};

export default RecentRatings;
