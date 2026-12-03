import { cn } from "@/lib/utils";
import { Band, Display, Kicker, Lede, type BandProps } from "./primitives";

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
 */
export const PageHead = ({
  kicker,
  title,
  lede,
  children,
  width,
  className,
}: {
  kicker: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
  width?: BandProps["width"];
  className?: string;
}) => (
  <Band ground="cream" size="sm" width={width} className={cn("pb-7 pt-8 sm:pb-9 sm:pt-12", className)}>
    <Kicker>{kicker}</Kicker>
    <Display as="h1" size="lg" className="mt-3 max-w-3xl text-story-ink">
      {title}
    </Display>
    {lede && <Lede className="mt-3 max-w-2xl">{lede}</Lede>}
    {children}
  </Band>
);

export default PageHead;
