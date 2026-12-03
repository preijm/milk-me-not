import { cn } from "@/lib/utils";
import { inferPlantBase } from "@/lib/plantBase";
import { TypeMark } from "./motifs";
import { PLANT_TONE } from "./plantTone";


/**
 * The drawn mark for what a product is made from, on its tile colour.
 *
 * Used where every row is the same brand, so a brand logo would repeat down
 * the list and say nothing: the plant is the thing that differs.
 */
export const PlantMark = ({ product, className }: { product: string; className?: string }) => {
  const base = inferPlantBase(product);
  const tone = PLANT_TONE[base.key] ?? PLANT_TONE.coconut;
  return (
    <span
      aria-hidden
      className={cn(
        // The ring keeps a tile visible on a hovered row, whose tint is the
        // same cream as the coconut and blend tiles.
        "flex shrink-0 items-center justify-center rounded-xl ring-1 ring-story-ink/8",
        tone.bg,
        tone.fg,
        className,
      )}
    >
      <TypeMark base={base.key} size={30} />
    </span>
  );
};

export default PlantMark;
