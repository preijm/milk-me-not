import { useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { ResultsSortList } from "@/components/results/ResultsSortList";
import { SORT_CATEGORIES, findSortLabel } from "@/components/results/sortOptions";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { isProductSortColumn, nextProductSort, type ProductSort, type ProductSortColumn } from "./brandProductSort";

type Props = { sort: ProductSort; onSort: (sort: ProductSort) => void };

const COLUMNS: { column: ProductSortColumn; label: string; className: string }[] = [
  { column: "product_name", label: "Product", className: "flex-1" },
  { column: "count", label: "Ratings", className: "w-24 shrink-0 justify-end" },
  { column: "avg_rating", label: "Score", className: "w-36 shrink-0 justify-end" },
];

/** The column headings of a brand's product list, from md up. */
export const ProductSortHeader = ({ sort, onSort }: Props) => (
  <div className="-mx-3 mb-1 hidden items-center gap-4 border-b-2 border-story-ink/10 px-3 pb-3 md:flex">
    <span className="w-12 shrink-0" aria-hidden />
    {COLUMNS.map((c) => (
      <button
        key={c.column}
        type="button"
        onClick={() => onSort(nextProductSort(sort, c.column))}
        aria-label={`Sort by ${c.label.toLowerCase()}`}
        className={cn(
          "story-kicker flex items-center gap-1 whitespace-nowrap text-story-muted-2 transition-colors hover:text-story-ink",
          c.className,
        )}
      >
        {c.label}
        {sort.column === c.column && <span aria-hidden>{sort.direction === "asc" ? "↑" : "↓"}</span>}
      </button>
    ))}
    <span className="w-[18px] shrink-0" aria-hidden />
  </div>
);

const CATEGORIES = SORT_CATEGORIES.filter((c) => c.options.every((o) => isProductSortColumn(o.column)));

/** The same sorts on a phone, where there are no headings to press. */
export const ProductSortSheet = ({ sort, onSort }: Props) => {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-story-ink/12 bg-white px-3 text-[0.8125rem] font-bold text-story-ink-2 md:hidden"
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden />
          {findSortLabel(sort)}
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[80vh] overflow-y-auto rounded-t-3xl border-story-ink/10 bg-story-cream"
      >
        <SheetHeader className="text-left">
          <SheetTitle className="story-serif text-[1.25rem] font-bold text-story-ink">Sort by</SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <ResultsSortList
            sortConfig={sort}
            categories={CATEGORIES}
            onSelect={(column, direction) => {
              if (isProductSortColumn(column)) onSort({ column, direction });
              setOpen(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
};
