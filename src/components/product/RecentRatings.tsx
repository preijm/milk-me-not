/**
 * A product's ratings as photo tiles, each opening its full story.
 *
 * The page used to give a signed-in reader a plain list and a signed-out one a
 * "members only" box, while the feed showed that same visitor every note and
 * photo. The rule is the feed's now, here too: all of it is public, the
 * username included.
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
import { pictureUrl, thumbnailPath } from "@/lib/imageCompression";
import { ArrowRight, ScoreMark, StoryButton, StoryDialog } from "@/components/story";
import { FeedHeader } from "@/components/feed/FeedHeader";
import { UserRound } from "lucide-react";
import { resolvePriceQuality } from "./useProductStory";
import { HIDDEN_NAME, nameOf, validDate } from "./ratingText";
import { RatingTile } from "./RatingTile";
import type { MilkTestResult } from "@/types/milk-test";

/** With the rate tile, two rows of five on a laptop; the rest wait behind "Show all". */
export const TILE_LIMIT = 9;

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
    // A fixed 4:3 frame the photo fills, cropped at the edges. Shown whole
    // (object-contain), a phone's portrait shot left a tinted band either
    // side in every dialog. The carton is nearly always mid-frame, and the
    // feed card crops the same way.
    <div className="overflow-hidden rounded-xl bg-story-cream-2">
      <img
        src={src}
        alt={alt}
        className="aspect-[4/3] w-full object-cover"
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
        <p className="story-serif px-1 text-[0.9375rem] italic leading-relaxed text-story-ink-2">
          &ldquo;{note}&rdquo;
        </p>
      )}

      {/* Plain facts, one kind of text. Each label reads into its value ("Drank it cold", "Bought at EDEKA"). The shop is where it
          was bought; the country is the rating's own, which is all most
          ratings carry. */}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-[0.875rem]">
        {test.drink_preference && <Fact label="Drank it">{humanizeLabel(test.drink_preference)}</Fact>}
        {shop && <Fact label="Bought at">{shop}</Fact>}
        {country && <Fact label="Bought in">{country}</Fact>}
        {pq && <Fact label="Value for money">{pq.label}</Fact>}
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
              Like and comment on ratings, and add your own. Free, and the same account the feed uses.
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
