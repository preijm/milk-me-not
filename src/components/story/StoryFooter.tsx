import { Link } from "react-router-dom";
import logoImg from "@/assets/logo-96.png";
import { cn } from "@/lib/utils";
import { Display, StoryButton, ArrowRight } from "./primitives";
import { MilkDrop, Sprig } from "./motifs";
import { useRateCta } from "./useRateCta";
import { SECONDARY_LINKS } from "./memberNav";

const COLUMNS: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: "Scoreboard",
    links: [
      { to: "/results", label: "Full scoreboard" },
      { to: "/brands", label: "Every brand" },
      { to: "/feed", label: "Latest ratings" },
    ],
  },
  {
    title: "The project",
    links: [
      { to: "/about", label: "Our story" },
      { to: "/faq", label: "How ratings work" },
      { to: "/contact", label: "Contact" },
      { to: "/privacy", label: "Privacy" },
    ],
  },
  {
    title: "Get the app",
    links: [
      { to: "/mobile-app", label: "Android & iPhone" },
      { to: "/install-guide", label: "Install guide" },
    ],
  },
];

/**
 * The site's floor: the map of the site, and on two pages a closing pitch.
 *
 * `pitch` adds the "Your turn" band above the columns. It used to close every
 * public page, the 404 and the privacy policy included, so a visitor who read
 * three pages was asked the same question three times. Home and About end on
 * it; everywhere else the page's own content is the last word.
 *
 * `variant="member"` is the short floor for readers who are signed in — same
 * ground, a fraction of the height.
 */
export const StoryFooter = ({
  variant = "full",
  pitch = false,
}: { variant?: "full" | "member"; pitch?: boolean } = {}) => {
  const cta = useRateCta();
  const year = new Date().getFullYear();

  /**
   * Signed in, the floor stops being a sitemap. The full footer is three
   * columns of "here is what this project is" — an advert for something the
   * reader has already joined, and on a phone it ran for screens underneath
   * their own notifications. Same ground, a fraction of the height.
   *
   * And on a phone it does not appear at all. Below `lg` the tab bar is pinned
   * to the bottom of the screen, which makes it the end of the page — putting a
   * footer immediately above it gives the page two endings, the lower of which
   * is not the real one. Desktop has no bar, so there the footer still does the
   * job of closing the page. Everything it links to is in the drawer's More
   * group, so nothing becomes unreachable by dropping it.
   */
  if (variant === "member") {
    // No edge of its own: the step from the band above is what marks where the
    // footer starts, so no page may end on a cream-2 band.
    return (
      <footer className="relative hidden overflow-hidden bg-story-feature text-story-feature-ink lg:block">
        <div className="relative z-10 mx-auto w-full max-w-304 px-5 py-9 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt="" className="h-8 w-8 rounded-[0.5rem] object-contain" width={32} height={32} />
              <span translate="no" className="font-display text-[1.05rem] font-extrabold tracking-[-0.03em] text-story-feature-ink">
                Milk Me Not
              </span>
            </div>
            <nav aria-label="More" className="flex flex-wrap gap-x-6 gap-y-2">
              {SECONDARY_LINKS.slice(0, 3).map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="text-[0.875rem] font-medium text-story-feature-text no-underline transition-colors hover:text-story-feature-accent"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <p className="mt-6 border-t border-story-feature-ink/12 pt-5 text-[0.8125rem] text-story-feature-quiet">
            © {year} Milk Me Not. Nobody pays us. Nobody ever has.
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative overflow-hidden bg-story-feature text-story-feature-ink">
      {/* Phones and tablets: the drop peeks in from the corner. On a wide
          screen that corner is far from the pitch, so from `lg` it moves into
          the empty half beside the headline instead (below). */}
      {pitch && (
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 text-story-green opacity-[0.16] lg:hidden">
          <MilkDrop size={340} />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute -left-10 bottom-10 text-story-green-dark opacity-[0.07]">
        <Sprig size={220} />
      </div>

      <div
        className={cn(
          "relative z-10 mx-auto w-full max-w-304 px-5 sm:px-8 lg:px-10",
          pitch ? "py-12 sm:py-20" : "py-10 sm:py-14",
        )}
      >
        {pitch && (
        <div className="relative">
        <div aria-hidden className="pointer-events-none absolute right-[10%] top-1/2 -translate-y-1/2 text-story-green opacity-[0.16] max-lg:hidden">
          <MilkDrop size={300} />
        </div>
        <div className="relative max-w-2xl">
          <Display as="p" size="xl" className="text-story-feature-ink">
            Your turn.
            <br />
            <span className="text-story-feature-display">What did you drink this week?</span>
          </Display>
          <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-story-feature-text">
            Ninety seconds, no photo required. Every rating makes the next person's shopping trip less of a gamble.
          </p>
          {/* Desktop only. Below `lg` a signed-out reader has the sticky bar
              pinned directly under this, carrying the same button — and on a
              phone the footer measured 1.52 screens, so the duplicate goes. */}
          <StoryButton onClick={cta.go} className="mt-8 max-lg:hidden">
            {cta.label}
            <ArrowRight />
          </StoryButton>
        </div>
        </div>
        )}

        <div
          className={cn(
            "grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-10 lg:grid-cols-4",
            pitch && "mt-10 border-t border-story-feature-ink/12 pt-8 sm:mt-16 sm:pt-12",
          )}
        >
          <div className="max-sm:col-span-2">
            <div className="flex items-center gap-2.5">
              <img src={logoImg} alt="" className="h-9 w-9 rounded-[0.55rem] object-contain" width={36} height={36} />
              <span translate="no" className="font-display text-[1.15rem] font-extrabold tracking-[-0.03em] text-story-feature-ink">
                Milk Me Not
              </span>
            </div>
            <p className="mt-4 max-w-[16rem] text-sm leading-relaxed text-story-feature-quiet">
              A community rating every plant milk on the shelf, one honest verdict at a time.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="story-kicker text-story-feature-quiet">{col.title}</p>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="text-[0.9375rem] font-medium text-story-feature-text no-underline transition-colors hover:text-story-feature-accent"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-story-feature-ink/12 pt-6 text-sm text-story-feature-quiet sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:pt-7">
          <p>© {year} Milk Me Not. Nobody pays us. Nobody ever has.</p>
          <p>Made by people who drink a worrying amount of oat milk.</p>
        </div>
      </div>
    </footer>
  );
};

export default StoryFooter;
