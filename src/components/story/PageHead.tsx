import { cn } from "@/lib/utils";
import { Band, Display, Kicker, Lede, type BandProps } from "./primitives";
import { CrestDivider } from "./motifs";
import { GROUND_FILL, type BandGround } from "./grounds";

/**
 * How an inner page introduces itself: its name, one line of orientation, and
 * then the page.
 *
 * Every public page used to open the way Home does — a kicker, a two-tone
 * headline at hero scale, a row of three statistics and a milk drop in a
 * circle. Once, that is a strong opening. On the scoreboard, the feed, the
 * brand index, Contact, How it works and Privacy as well, it was the template
 * showing through: the same first screen six times, and on the pages people
 * open to look something up it pushed the thing they came for below the fold.
 *
 * Home keeps the big opening. Everything else gets this: no illustration, no
 * repeated totals, one ink colour, and a height that leaves the first screen
 * to the content. A page that needs something extra under the lede — the
 * score legend, a link — passes it as children.
 *
 * `into` names the ground of the band that follows. The head then ends in the
 * same crest the homepage uses between its hero and the board, instead of a
 * straight seam where the light-green head meets a white page — the seam read
 * as a stripe across the scoreboard and the feed. `edgeClassName` lets a page
 * hide the crest wherever it hides the head itself.
 */
export const PageHead = ({
  kicker,
  title,
  lede,
  children,
  width,
  className,
  into,
  edgeClassName,
}: {
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
  width?: BandProps["width"];
  className?: string;
  into?: BandGround;
  edgeClassName?: string;
}) => (
  <>
    <Band ground="cream" size="sm" width={width} className={cn("pb-7 pt-8 sm:pb-9 sm:pt-12", className)}>
      <Kicker>{kicker}</Kicker>
      <Display as="h1" size="lg" className="mt-3 max-w-3xl text-story-ink">
        {title}
      </Display>
      {lede && <Lede className="mt-3 max-w-2xl">{lede}</Lede>}
      {children}
    </Band>
    {into && <PageEdge into={into} className={edgeClassName} />}
  </>
);

/** The crest that carries a cream page head into the band below it. */
export const PageEdge = ({ into, className }: { into: BandGround; className?: string }) => (
  <div aria-hidden className={cn("bg-story-cream", GROUND_FILL[into], className)}>
    <CrestDivider className="-mb-px block h-8 w-full sm:h-12" />
  </div>
);

export default PageHead;
