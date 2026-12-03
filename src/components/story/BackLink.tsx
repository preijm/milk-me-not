import { Link } from "react-router-dom";
import { ArrowRight } from "./primitives";

/**
 * The way back up from a detail page to the list it came from.
 *
 * A bordered pill, so it reads as a button. It was a line of small grey text
 * above the title on a brand page and on a product page — the site's owner
 * described it as hidden, and on a page whose only other route out is the
 * main menu, the way back should not need finding.
 */
export const BackLink = ({ to, children }: { to: string; children: React.ReactNode }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-story-ink/12 bg-white py-2 pl-3.5 pr-4 text-[0.875rem] font-bold text-story-ink no-underline transition-colors hover:bg-story-cream-2"
  >
    <ArrowRight className="rotate-180" />
    {children}
  </Link>
);

export default BackLink;
