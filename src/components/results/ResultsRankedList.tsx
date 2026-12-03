import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ScoreMark, StoryCard } from "@/components/story";
import { ProductIdentity } from "@/components/story/ProductIdentity";
import { backState } from "@/lib/backOrigin";
import { cn } from "@/lib/utils";
import { type AggregatedResult, type SortConfig } from "@/hooks/useAggregatedResults";

type ResultsRankedListProps = {
  results: AggregatedResult[];
  sortConfig: SortConfig;
  onSort: (column: string) => void;
  /** A row to light up briefly: the milk a product page sent you to. */
  highlightId?: string | null;
};

const HEADERS: { column: string; label: string; className: string }[] = [
  { column: "product_name", label: "Product", className: "flex-1 min-w-0" },
  { column: "count", label: "Ratings", className: "w-24 shrink-0 justify-end" },
  { column: "avg_rating", label: "Score", className: "w-44 shrink-0 justify-end" },
];

/**
 * The desktop ranking: a dense, edge-to-edge list where the score is the
 * biggest thing on the row and its tier is legible without hovering.
 */
export const ResultsRankedList = ({ results, sortConfig, onSort, highlightId }: ResultsRankedListProps) => {
  const back = backState(useLocation(), "All ratings");

  // In a card, like the charts and the map beside it and the brand table: the
  // table was the one view on this page that sat on the bare ground, so
  // switching tabs jumped between framed and unframed.
  return (
  <StoryCard className="px-6 pb-1 pt-6 lg:px-8">
    <div className="-mx-3 mb-1 flex items-center gap-4 border-b-2 border-story-ink/10 px-3 pb-3">
      <span className="w-10 shrink-0" aria-hidden />
      <span className="w-14 shrink-0" aria-hidden />
      {HEADERS.map((h) => (
        <button
          key={h.column}
          type="button"
          onClick={() => onSort(h.column)}
          className={cn("story-kicker flex items-center gap-1 text-story-muted-2 transition-colors hover:text-story-ink", h.className)}
        >
          {h.label}
          {sortConfig.column === h.column && <span aria-hidden>{sortConfig.direction === "asc" ? "↑" : "↓"}</span>}
        </button>
      ))}
      <span className="w-[18px] shrink-0" aria-hidden />
    </div>

    <ol className="story-rows -mx-3 flex flex-col">
      {results.map((r, i) => {
        const position = i + 1;
        return (
          <li
            key={r.product_id}
            data-product-id={r.product_id}
            className={cn(
              "rounded-xl border-b border-story-ink/8 transition-colors duration-700 last:border-b-0",
              highlightId === r.product_id && "bg-story-green/12",
            )}
          >
            {/* A real link, so a row can be opened in a tab, copied, shared
                and crawled. The sort headers above stay buttons: they change
                this page rather than going anywhere. */}
            <Link
              to={`/product/${r.product_id}`}
              state={back}
              // The same hover the feed and brand rows use: a soft tint and the
              // arrow nudging right. No underline on the name as well — the
              // tint already says the row is a link. The negative margin on the list and
              // the header lets the tint and every line run equally wide.
              className="group flex items-center gap-4 rounded-xl px-3 py-5 text-left no-underline transition-colors hover:bg-story-cream-2 focus-visible:bg-story-cream-2 focus-visible:outline-hidden"
            >
              <span className="story-num w-10 shrink-0 text-[1.35rem] leading-none text-story-muted-2">
                {position}
              </span>
              {/* This view used to drop flavours entirely — properties only —
                  so three Oatly rows differing only by flavour were identical
                  here. */}
              <ProductIdentity
                brand={r.brand_name}
                product={r.product_name}
                properties={r.property_names}
                flavors={r.flavor_names}
                isBarista={r.is_barista}
                size="lg"
                className="flex-1"
              />

              <span className="w-24 shrink-0 text-right font-sans text-[0.9375rem] font-bold text-story-muted">
                {r.count}
              </span>

              <ScoreMark
                score={r.avg_rating}
                size="md"
                className="w-44 shrink-0 flex-row items-baseline justify-end gap-2.5"
              />

              <ArrowRight className="shrink-0 text-story-muted-2 transition-transform group-hover:translate-x-0.5 group-hover:text-story-ink" />
            </Link>
          </li>
        );
      })}
    </ol>
  </StoryCard>
  );
};
