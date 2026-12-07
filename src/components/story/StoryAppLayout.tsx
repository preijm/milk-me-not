import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { StoryHeader } from "./StoryHeader";
import { StoryFooter } from "./StoryFooter";
import { StoryAppBar } from "./StoryAppBar";

export type StoryAppLayoutProps = {
  children: React.ReactNode;
  /**
   * The page's one line. Omit it for a page that needs no introduction — the
   * rate form, which is only ever reached by pressing Rate.
   */
  title?: string;
  /** Constrain the body column. Settings forms want narrow; grids want wide. */
  width?: "narrow" | "wide";
  /** Renders a back link above the title, for sub-steps of a larger flow. */
  back?: { to: string; label: string };
  className?: string;
};

const BackArrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden>
    <path d="M19 12H6m5.5 6.5L5 12l6.5-6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * The shell the signed-in pages share.
 *
 * Same header, palette, type and grounds as the public story pages, so the
 * crossing from /results into /add does not change products — but with member
 * navigation in place of the marketing call to action, because someone on this
 * side of the sign-in has already been sold.
 *
 * The head is one short title in the site's own voice, at every width. It used
 * to be the marketing hero in miniature — kicker, a two-line headline, a lede
 * and a milk drop — which on the rate form pushed the first field 40% of the
 * way down a desktop screen and a quarter of the way down a phone. The voice
 * survives in the wording of the title; the height does not.
 */
export const StoryAppLayout = ({ children, title, width = "narrow", back, className }: StoryAppLayoutProps) => {
  const location = useLocation();
  // Pointing the header CTA at the page you are already on reads as a dead end.
  const onRateFlow = location.pathname.startsWith("/add");

  return (
    <div className={cn("story-surface flex min-h-dvh flex-col", className)}>
      <StoryHeader hideCta={onRateFlow} />

      <main className="flex-1 px-5 pb-24 pt-5 sm:px-8 lg:px-10 lg:pb-16 lg:pt-10">
        <div className={cn("mx-auto w-full", width === "narrow" ? "max-w-2xl" : "max-w-304")}>
          {back && (
            <Link
              to={back.to}
              className="-mt-3 mb-0.5 inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] font-bold text-story-muted no-underline transition-colors hover:text-story-green-dark"
            >
              <BackArrow />
              {back.label}
            </Link>
          )}
          {title && (
            <h1 className="story-display mb-5 text-[1.6rem] leading-[1.1] text-story-ink lg:mb-6">{title}</h1>
          )}
          {children}
        </div>
      </main>

      <div className="pb-19 lg:pb-0">
        <StoryFooter variant="member" />
      </div>
      <StoryAppBar />
    </div>
  );
};

export default StoryAppLayout;
