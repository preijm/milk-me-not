import { Link } from "react-router-dom";
import { ArrowRight, Band, Kicker, MilkDrop, getTier } from "@/components/story";
import { cn } from "@/lib/utils";
import type { MilkTestResult } from "@/types/milk-test";

type FeedPullQuoteProps = {
  items: MilkTestResult[];
  className?: string;
};

/**
 * A second shape between the hero and the card stream — one real tasting
 * note set at editorial scale, not another repeated card. Picks the
 * best-scored note actually left by someone in the window currently loaded,
 * so it changes as the real feed changes.
 */
export const FeedPullQuote = ({ items, className }: FeedPullQuoteProps) => {
  const withNotes = items.filter((i) => !!i.notes?.trim());
  const pool = withNotes.length > 0 ? withNotes : items;
  const featured = [...pool].sort((a, b) => b.rating - a.rating)[0];
  if (!featured) return null;

  const tier = getTier(featured.rating);

  return (
    <Band ground="feature" size="md" className={cn(className)}>
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 text-story-green opacity-15 sm:opacity-40">
        <MilkDrop size={280} variant="solid" />
      </div>
      <div className="relative max-w-3xl">
        <Kicker>Verdict of the moment</Kicker>
        <p className="story-serif mt-6 text-[clamp(1.5rem,4.2vw,2.75rem)] italic leading-[1.22] text-story-feature-ink">
          {featured.notes ? `“${featured.notes}”` : `“${tier.blurb}”`}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="story-num text-[2rem] leading-none" style={{ color: tier.ink }}>
            {featured.rating.toFixed(1)}
          </span>
          <span className="text-sm font-bold uppercase tracking-widest" style={{ color: tier.ink }}>
            {tier.name}
          </span>
          <span className="hidden text-story-feature-quiet sm:inline">·</span>
          <span className="text-[0.9375rem] font-medium text-story-feature-text" translate="no">
            {featured.brand_name ?? "Unknown brand"} · {featured.product_name ?? "Unknown product"}
          </span>
          {featured.username && (
            <>
              <span className="hidden text-story-feature-quiet sm:inline">·</span>
              <span className="text-[0.9375rem] font-medium text-story-feature-text" translate="no">
                {featured.username}
              </span>
            </>
          )}
        </div>
        {featured.product_id && (
          <Link
            to={`/product/${featured.product_id}`}
            className="relative mt-7 inline-flex items-center gap-2 text-[0.9375rem] font-bold text-story-feature-accent no-underline hover:underline"
          >
            See the full verdict
            <ArrowRight />
          </Link>
        )}
      </div>
    </Band>
  );
};
