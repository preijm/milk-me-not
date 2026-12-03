import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { humanizeLabel } from "@/lib/labels";
import { PLANT_BASES } from "@/lib/plantBase";
import { NO_FILTERS, type FilterOptions } from "@/hooks/useResultsState";

type ResultsFilterPanelProps = {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  showMyResults: boolean;
};

const Chip = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      "rounded-full border-[1.5px] px-3 py-1.5 text-[0.8125rem] font-bold leading-none transition-colors",
      active
        ? "border-story-green bg-story-green text-white"
        : "border-story-ink/15 bg-transparent text-story-ink-2 hover:bg-story-ink/5",
    )}
  >
    {children}
  </button>
);

/**
 * A group that stays folded until it is wanted.
 *
 * Properties and flavours are thirty-odd chips between them, most of which a
 * given reader never touches. Open, they made the panel taller than a laptop
 * screen and buried the two filters people reach for first. Folded, the header
 * still says how many are switched on, so nothing active is ever hidden.
 */
const FoldedGroup = ({
  label,
  activeCount,
  total,
  children,
}: {
  label: string;
  activeCount: number;
  total: number;
  children: React.ReactNode;
}) => {
  // Starts open when something inside is already on — a shared link with a
  // flavour filter should show which flavour.
  const [open, setOpen] = useState(activeCount > 0);
  return (
    <div className="border-t border-story-ink/8 pt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left text-[0.8125rem] font-bold text-story-ink-2"
      >
        <span>
          {label}
          <span className="ml-1.5 font-medium text-story-muted-2">
            {activeCount > 0 ? `${activeCount} on` : total}
          </span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-story-muted-2 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && <div className="mt-3 flex flex-wrap gap-1.5">{children}</div>}
    </div>
  );
};

const toggled = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

/**
 * The filter controls, shared verbatim between the desktop popover and the
 * mobile sheet. Raw property/flavour keys always run through `humanizeLabel`
 * before a shopper sees them.
 *
 * Plant comes first because it is how people choose a milk, and it was the one
 * thing this panel could not do — it only worked from the homepage tiles or by
 * typing "oat" into search.
 */
export const ResultsFilterPanel = ({ filters, onFiltersChange, showMyResults }: ResultsFilterPanelProps) => {
  const { data: properties = [] } = useQuery({
    queryKey: ["properties"],
    queryFn: async () => {
      const { data } = await supabase.from("properties").select("*").order("ordering", { ascending: true });
      return data || [];
    },
  });

  const { data: flavors = [] } = useQuery({
    queryKey: ["flavors"],
    queryFn: async () => {
      const { data } = await supabase.from("flavors").select("*").order("ordering", { ascending: true });
      return data || [];
    },
  });

  const hasActive =
    filters.plants.length > 0 ||
    filters.barista ||
    filters.myResultsOnly ||
    filters.properties.length > 0 ||
    filters.flavors.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="story-kicker text-story-muted-2">Show me only</p>
        {hasActive && (
          <button
            type="button"
            onClick={() => onFiltersChange(NO_FILTERS)}
            className="text-[0.75rem] font-bold text-story-green-dark hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div>
        <p className="mb-2 text-[0.8125rem] font-bold text-story-ink-2">Plant</p>
        <div className="flex flex-wrap gap-1.5">
          {PLANT_BASES.map((plant) => (
            <Chip
              key={plant.key}
              active={filters.plants.includes(plant.key)}
              onClick={() => onFiltersChange({ ...filters, plants: toggled(filters.plants, plant.key) })}
            >
              {plant.label}
            </Chip>
          ))}
        </div>
      </div>

      {showMyResults && (
        <div className="flex flex-wrap gap-1.5">
          <Chip
            active={filters.myResultsOnly}
            onClick={() => onFiltersChange({ ...filters, myResultsOnly: !filters.myResultsOnly })}
          >
            My ratings only
          </Chip>
        </div>
      )}

      {/* Barista leads the properties. It is stored apart from them — a yes/no
          on the product rather than a row in the properties table — and the
          panel used to mirror that with a chip on a line of its own, which to
          a reader is just one more property left outside its group. */}
      <FoldedGroup
        label="Properties"
        activeCount={filters.properties.length + (filters.barista ? 1 : 0)}
        total={properties.length + 1}
      >
        <Chip active={filters.barista} onClick={() => onFiltersChange({ ...filters, barista: !filters.barista })}>
          Barista blend
        </Chip>
        {properties.map((property) => (
          <Chip
            key={property.id}
            active={filters.properties.includes(property.key)}
            onClick={() => onFiltersChange({ ...filters, properties: toggled(filters.properties, property.key) })}
          >
            {humanizeLabel(property.name) || humanizeLabel(property.key)}
          </Chip>
        ))}
      </FoldedGroup>

      {flavors.length > 0 && (
        <FoldedGroup label="Flavours" activeCount={filters.flavors.length} total={flavors.length}>
          {flavors.map((flavor) => (
            <Chip
              key={flavor.id}
              active={filters.flavors.includes(flavor.key)}
              onClick={() => onFiltersChange({ ...filters, flavors: toggled(filters.flavors, flavor.key) })}
            >
              {humanizeLabel(flavor.name) || humanizeLabel(flavor.key)}
            </Chip>
          ))}
        </FoldedGroup>
      )}
    </div>
  );
};
