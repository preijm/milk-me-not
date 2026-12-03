import { cn } from "@/lib/utils";
import { inferPlantBase, plantBasesIn } from "@/lib/plantBase";
import { TypeMark } from "./motifs";
import { PLANT_TONE } from "./plantTone";

const toneFor = (key: string) => PLANT_TONE[key] ?? PLANT_TONE.coconut;

// The ring keeps a tile visible on a hovered row, whose tint is the same cream
// as the coconut and blend tiles.
const TILE =
  "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 ring-story-ink/8";

/**
 * The drawn mark for what a product is made from, on its tile colour.
 *
 * Used where every row is the same brand, so a brand logo would repeat down
 * the list and say nothing: the plant is the thing that differs. A product
 * naming several plants ("Oat, Soya") splits the tile between the first two.
 */
export const PlantMark = ({ product, className }: { product: string; className?: string }) => {
  const [first, second] = plantBasesIn(product);

  if (first && second) {
    const a = toneFor(first.key);
    const b = toneFor(second.key);
    return (
      <span aria-hidden className={cn(TILE, a.bg, className)}>
        <span className={cn("absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]", b.bg)} />
        <TypeMark base={first.key} size={22} className={cn("absolute left-[6%] top-[6%]", a.fg)} />
        <TypeMark base={second.key} size={22} className={cn("absolute bottom-[6%] right-[6%]", b.fg)} />
      </span>
    );
  }

  const base = inferPlantBase(product);
  const tone = toneFor(base.key);
  return (
    <span aria-hidden className={cn(TILE, tone.bg, tone.fg, className)}>
      <TypeMark base={base.key} size={30} />
    </span>
  );
};

export default PlantMark;
