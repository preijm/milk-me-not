import { Link, useLocation } from "react-router-dom";
import { readBack } from "@/lib/backOrigin";
import { ArrowRight } from "./primitives";

/**
 * The way back up from a detail page to the list it came from.
 *
 * A round arrow with the destination beside it. It was small grey text, which
 * read as hidden, and then a white bordered pill, which competed with the
 * title. `to` and the label are the fallback for someone who arrived by a
 * direct link; anyone who came from a list here goes back to that list with
 * its filters (see lib/backOrigin).
 */
export const BackLink = ({ to, children }: { to: string; children: React.ReactNode }) => {
  const origin = readBack(useLocation().state);
  return (
    <Link
      to={origin?.to ?? to}
      state={origin?.back ? { back: origin.back } : undefined}
      className="group inline-flex min-h-11 items-center gap-2.5 rounded-full pr-2 text-[0.875rem] font-bold text-story-ink-2 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-story-green-dark"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-story-cream-2 transition-colors group-hover:bg-story-green group-hover:text-white">
        <ArrowRight className="rotate-180" />
      </span>
      {origin?.label ?? children}
    </Link>
  );
};

export default BackLink;
