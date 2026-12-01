import { ChartBar, MapPin, Table2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type ViewType = "table" | "charts" | "map";

interface ResultsViewSwitcherProps {
  view: ViewType;
  onViewChange: (view: ViewType) => void;
  /** Which views to offer. Defaults to all of them. */
  available?: ViewType[];
  /**
   * Spread the tabs across the caller's full width instead of sizing to their
   * labels.
   *
   * On a phone this row gets a line to itself, and content-width tabs left a
   * ragged 90px of white after "Map" — the pill looked like it had failed to
   * load rather than like a control that had finished. Beside the heading on a
   * desktop the opposite is true: it should take only the room it needs.
   */
  fill?: boolean;
  /**
   * Icons only, for the slot beside a member's page title on a phone. The
   * three labelled tabs are about 260px wide and the title about 190px, which
   * does not fit in 350px; three icons do. Each tab keeps its name as an
   * accessible label and a tooltip.
   */
  compact?: boolean;
  className?: string;
}

const VIEWS: { key: ViewType; label: string; icon: LucideIcon }[] = [
  { key: "table", label: "Table", icon: Table2 },
  { key: "charts", label: "Charts", icon: ChartBar },
  { key: "map", label: "Map", icon: MapPin },
];

export const ResultsViewSwitcher = ({ view, onViewChange, available, fill = false, compact = false, className }: ResultsViewSwitcherProps) => (
  <div
    role="tablist"
    aria-label="Results view"
    className={cn(
      "shrink-0 items-center gap-1 rounded-full border-[1.5px] border-story-ink/10 bg-white p-1",
      fill ? "flex w-full" : "inline-flex",
      className,
    )}
  >
    {VIEWS.filter((v) => !available || available.includes(v.key)).map((v) => (
      <button
        key={v.key}
        type="button"
        role="tab"
        aria-selected={view === v.key}
        aria-label={compact ? v.label : undefined}
        title={compact ? v.label : undefined}
        onClick={() => onViewChange(v.key)}
        className={cn(
          "flex items-center gap-1.5 rounded-full py-2 text-[0.8125rem] font-bold transition-colors",
          compact ? "px-2.5" : "px-3.5",
          fill && "flex-1 justify-center",
          view === v.key ? "bg-story-green text-white" : "text-story-ink-2 hover:bg-story-cream-2",
        )}
      >
        <v.icon className={compact ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
        {!compact && v.label}
      </button>
    ))}
  </div>
);
