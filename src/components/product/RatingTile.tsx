import { useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNowStrict } from "date-fns";
import { humanizeLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { pictureUrl, thumbnailPath } from "@/lib/imageCompression";
import { MilkDrop, ScoreMark } from "@/components/story";
import type { MilkTestResult } from "@/types/milk-test";
import { nameOf, validDate } from "./ratingText";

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

/**
 * One rating at a glance: the photo, so you can see it was the same carton,
 * the name and score, how and when it was drunk, and a line of the note.
 *
 * It opens the rating's dialog on the product page (`onOpen`), or is a link
 * to the product elsewhere (`to`), such as the sign-in page.
 */
export const RatingTile = ({ test, onOpen, to }: { test: MilkTestResult; onOpen?: () => void; to?: string }) => {
  const date = validDate(test.created_at);
  const note = test.notes?.trim();
  const drink = test.drink_preference ? humanizeLabel(test.drink_preference) : null;
  const meta = [drink, date && `${formatDistanceToNowStrict(date)} ago`].filter(Boolean).join(" · ");

  const label = `${to ? "See" : "Open"} the ${test.rating.toFixed(1)} rating${test.nameHidden ? "" : ` by ${nameOf(test)}`}`;
  const Frame = (to ? Link : "button") as React.ElementType;
  const frame = to ? { to, "aria-label": label } : { type: "button", onClick: onOpen, "aria-label": label };

  return (
    <li className="min-w-0">
      <Frame
        {...frame}
        className="story-hairline group flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white text-left no-underline transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgba(27,36,33,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-story-green focus-visible:ring-offset-2 motion-reduce:transition-none"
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
      </Frame>
    </li>
  );
};

