import { formatDistanceToNow } from "date-fns";
import { PageHead } from "@/components/story";
import { MemberPageHead } from "@/components/story/MemberPageHead";
import { cn } from "@/lib/utils";
import type { MilkTestResult } from "@/types/milk-test";

type FeedHeroProps = {
  items: MilkTestResult[];
  isLoading: boolean;
  isAuthenticated: boolean;
};

/**
 * The feed's opening line: what this is and how fresh it is, then the cards.
 *
 * It used to be a full hero with the site totals and a button. The totals are
 * Home's to give, the button is already in the header and the phone bar, and
 * the page's own proof is the first card — so the head gets out of its way.
 */
export const FeedHero = ({ items, isLoading, isAuthenticated }: FeedHeroProps) => {
  const latest = items[0];
  const latestAgo = latest ? formatDistanceToNow(new Date(latest.created_at), { addSuffix: true }).replace("about ", "") : null;

  const proof = isLoading
    ? "Loading the latest pours…"
    : items.length > 0
      ? `${items.length} tastings below, the newest from ${latestAgo}. No stock photos, no brand copy.`
      : "The moment someone rates a carton, it lands here. No stock photos, no brand copy.";

  const joinPitch = !isLoading && !isAuthenticated
    ? " Join free to comment, like the ones you agree with, and add your own."
    : "";

  return (
    <>
      {/* A member on a phone gets the page's name and the freshness, not the
          pitch. See MemberPageHead for why. */}
      {isAuthenticated && (
        <MemberPageHead
          kicker="Live from the community"
          title="The feed"
          meta={isLoading ? "Loading the latest pours…" : `${items.length} ${items.length === 1 ? "verdict" : "verdicts"}${latestAgo ? `, newest ${latestAgo}` : ""}`}
          className="lg:hidden"
        />
      )}

      <PageHead
        kicker="Live from the community"
        title="Real people, real cartons, poured recently."
        lede={
          <>
            {proof}
            {joinPitch}
          </>
        }
        className={cn(isAuthenticated && "hidden lg:block")}
        into="paper"
        edgeClassName={cn(isAuthenticated && "hidden lg:block")}
      />
    </>
  );
};
