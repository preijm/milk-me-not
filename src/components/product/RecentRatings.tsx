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
 * it, where they bought it and in which country, the price call when they gave
 * one. Likes and comments stay on the feed.
 *
 * The first tile is the reader's own: "Rate it yourself". It took the place of
 * the hero's button, so the page asks once, beside the ratings it would join.
 */
import { useEffect, useState } from "react";
import { formatDistanceToNowStrict, format } from "date-fns";
import { humanizeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { pictureUrl, thumbnailPath } from "@/lib/imageCompression";
import { ArrowRight, MilkDrop, ScoreMark, StoryButton, StoryDialog } from "@/components/story";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { UserRound } from "lucide-react";
import { resolvePriceQuality } from "./useProductStory";
import type { MilkTestResult } from "@/types/milk-test";

/** With the rate tile, two rows of five on a laptop; the rest wait behind "Show all". */
export const TILE_LIMIT = 9;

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

  if (!path || !src || failed) {
    // The feed's own "no photo" frame. It used to be the score in its tier's
    // tint, which put the same number in the tile twice.
    return (
      <span className="relative flex aspect-square w-full items-center justify-center bg-story-cream-2" aria-hidden>
        <span className="text-story-ink/8">
          <MilkDrop size={72} variant="solid" />
        </span>
        <span className="absolute bottom-2.5 text-[0.625rem] font-bold uppercase tracking-widest text-story-muted-2">
          No photo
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

/** The reader's own tile: rate this carton, or change the rating they gave it. */
const RateTile = ({ onRate }: { onRate: () => void }) => (
  <li className="min-w-0">
    <button
      type="button"
      onClick={onRate}
      className="group flex h-full min-h-[12rem] w-full flex-col items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed border-story-green/50 bg-story-green-wash/40 p-4 text-center transition-colors hover:border-story-green hover:bg-story-green-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-story-green focus-visible:ring-offset-2"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-story-green text-white shadow-[0_8px_20px_-8px_rgba(0,184,92,0.7)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      <span className="font-display text-[1.0625rem] font-bold leading-tight text-story-ink">Rate it yourself</span>
      <span className="text-[0.75rem] font-medium text-story-muted-2">Takes a minute</span>
    </button>
  </li>
);

/**
 * The photo at reading size. Shows the thumbnail the tile already loaded,
 * then the original once it has arrived. Not a button: the dialog already is
 * the enlarged view, and a second tap into a photo-only view was one too many.
 */
const DialogPhoto = ({ path, alt }: { path: string; alt: string }) => {
  const thumb = pictureUrl(thumbnailPath(path));
  const full = pictureUrl(path);
  const [src, setSrc] = useState(thumb);

  // Remounted per rating (the detail is keyed on it), so `src` never carries
  // one rating's photo into another's.
  useEffect(() => {
    const img = new Image();
    img.onload = () => setSrc(full);
    img.src = full;
    return () => {
      img.onload = null;
    };
  }, [thumb, full]);

  return (
    <div className="flex items-center justify-center overflow-hidden rounded-xl bg-story-cream-2">
      <img
        src={src}
        alt={alt}
        className="max-h-[min(45vh,26rem)] w-auto max-w-full object-contain"
        onError={() => src !== full && setSrc(full)}
      />
    </div>
  );
};

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <>
    <dt className="text-story-muted">{label}</dt>
    <dd className="min-w-0 font-bold text-story-ink">{children}</dd>
  </>
);

/**
 * The byline when the name is withheld: a plain person, not an initial. The
 * feed's "M" came from the placeholder "Milk Me Not member", so every hidden
 * rater wore the same letter as if it were theirs.
 */
const HiddenByline = ({ date }: { date: Date | null }) => (
  <div className="flex min-w-0 flex-1 items-center gap-2.5">
    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-story-cream-2 text-story-muted">
      <UserRound size={18} strokeWidth={2} />
    </span>
    <div className="flex min-w-0 flex-col">
      <span aria-hidden className="select-none truncate text-sm font-bold text-story-ink blur-xs" translate="no">
        {HIDDEN_NAME}
      </span>
      <span className="sr-only">Name visible to members</span>
      {date && (
        <span className="text-[0.75rem] font-medium text-story-muted-2">
          {formatDistanceToNowStrict(date, { addSuffix: true })}
        </span>
      )}
    </div>
  </div>
);

/**
 * Everything about one rating: who, the photo, the note and the facts. Likes
 * and comments stay on the feed; this is the carton's page, not the post's.
 */
const RatingDetail = ({ test }: { test: MilkTestResult }) => {
  const date = validDate(test.created_at);
  const note = test.notes?.trim();
  const pq = resolvePriceQuality(test.price_quality_ratio);
  const shop = test.shop_name?.trim() || test.shop?.trim();
  const country = countryName(test.country_code ?? test.shop_country_code);

  return (
    <div className="flex flex-col gap-5">
      {/* Byline first, photo after: with the photo on top, the dialog's close
          button sat on the picture. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pr-10">
        {test.nameHidden ? (
          <HiddenByline date={date} />
        ) : (
          <FeedHeader
            username={nameOf(test)}
            createdAt={date ? test.created_at : new Date().toISOString()}
            className="min-w-0 flex-1"
          />
        )}
        <ScoreMark score={test.rating} size="lg" className="shrink-0 justify-end" />
      </div>

      {test.picture_path && (
        <DialogPhoto
          path={test.picture_path}
          alt={`${test.brand_name ?? ""} ${test.product_name ?? ""}`.trim()}
        />
      )}

      {note && (
        <p className="story-serif rounded-xl bg-white px-4 py-3 text-[0.9375rem] italic leading-relaxed text-story-ink-2">
          &ldquo;{note}&rdquo;
        </p>
      )}

      {/* Plain facts, one kind of text. The shop is where it was bought; the
          country is the rating's own, which is all most ratings carry. */}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-[0.875rem]">
        {test.drink_preference && <Fact label="How they drank it">{humanizeLabel(test.drink_preference)}</Fact>}
        {shop && <Fact label="Bought at">{shop}</Fact>}
        {country && <Fact label="Country">{country}</Fact>}
        {pq && <Fact label="Price for what you get">{pq.label}</Fact>}
        {date && <Fact label="Rated on">{format(date, "d MMMM yyyy")}</Fact>}
      </dl>

    </div>
  );
};

export const RecentRatings = ({
  ratings,
  isAuthed,
  onJoin,
  onRate,
}: {
  ratings: MilkTestResult[];
  isAuthed: boolean;
  onJoin: () => void;
  onRate: () => void;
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
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        <RateTile onRate={onRate} />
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
        <div className="mt-8 flex w-full flex-col items-start gap-4 rounded-2xl bg-story-cream-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-display text-[1.125rem] font-bold text-story-ink">Join the community</p>
            <p className="mt-0.5 text-[0.9375rem] text-story-muted">
              See who rated it, like and comment, and add your own. Free, and the same account the feed uses.
            </p>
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
        // A 10.0 is a pixel wider than the room beside a name; a stray
        // sideways scrollbar is worse than a clipped pixel of shadow.
        className="overflow-x-hidden"
      >
        {open && <RatingDetail key={open.id} test={open} />}
      </StoryDialog>
    </div>
  );
};

export default RecentRatings;
