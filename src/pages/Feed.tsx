import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { STATIC_SEO } from "@/lib/staticSeo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobileOrTablet } from "@/hooks/use-mobile";
import { useHighlightScroll } from "@/hooks/useHighlightScroll";
import { Band, SectionHead, StoryLayout } from "@/components/story";
import { cn } from "@/lib/utils";
import { FeedHero } from "@/components/feed/FeedHero";
import { FeedContent } from "@/components/feed/FeedContent";
import { MilkTestResult } from "@/types/milk-test";

/**
 * What a signed-out reader gets in place of a member's name. It is drawn
 * blurred, so the card still has the shape of a byline without saying whose
 * it is. Being a placeholder, it gives nothing away if someone un-blurs it.
 */
const HIDDEN_NAME = "Milk Me Not member";

/** A visitor sees this many verdicts, then the invitation to join. */
export const VISITOR_FEED_LIMIT = 9;

const Feed = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const highlightTestId = searchParams.get("testId");
  const isMobileOrTablet = useIsMobileOrTablet();

  const { data: feedItems = [], isLoading } = useQuery({
    queryKey: ["feed", user?.id || "anonymous"],
    queryFn: async () => {
      // Signed-in readers get the full recent stream; strangers get enough of
      // it to be sold on the community without the query becoming unbounded.
      const limit = user ? 50 : VISITOR_FEED_LIMIT;
      const { data, error } = await supabase.rpc("get_all_milk_tests", {
        page_limit: limit,
        page_offset: 0,
      });
      if (error) throw error;

      // Filter out posts from 1970 (invalid dates)
      const validData = (data || []).filter((item) => {
        const year = new Date(item.created_at).getFullYear();
        return year !== 1970;
      });

      const items = validData as MilkTestResult[];

      // Who rated what is for members. A visitor still sees the carton, the
      // score, the note and the photo — just not whose they are.
      //
      // `get_all_milk_tests` withholds this at the source: it returns null for
      // `username` and `user_id` to a signed-out request. This puts a byline
      // where the name would be, and is keyed on the session rather than on
      // the value so it holds whether or not the names arrive.
      return user ? items : items.map((item) => ({ ...item, username: HIDDEN_NAME, user_id: null, nameHidden: true }));
    },
  });

  // Scroll to specific test when coming from notification
  useHighlightScroll({
    targetId: highlightTestId,
    idPrefix: "test-",
    enabled: feedItems.length > 0,
  });

  // There was a preload here that fetched every photo in the feed at once, so
  // that Edge's full-page screenshot would capture loaded images. It cost a
  // signed-in phone the entire feed up front — fifty originals, about 150MB —
  // to serve a screenshot tool. `FeedImage` loads thumbnails lazily now, which
  // is the opposite trade and the right one.

  return (
    <StoryLayout>
      <Seo
        {...STATIC_SEO["/feed"]}
        path="/feed"
      />

      <FeedHero items={feedItems} isLoading={isLoading} isAuthenticated={!!user} />

      {/* There was a "Verdict of the moment" band here: one review set at
          editorial scale. It was 500px showing a card that appears again in
          the stream a moment later, and it pushed the feed itself off the
          first screen, so it went. */}

      {/* One ground the whole way down for a member on a phone.
          The compact head sits on cream and this band was paper, so a hard
          seam landed 106px into the page — on a desktop the same change of
          ground arrives after a tall hero and reads as editorial rhythm, but
          at that height it is just a stripe. Cards are white, so cream also
          gives them an edge they never had against paper. Desktop keeps the
          white band, reached through the head's crest (see PageHead) rather
          than a straight edge. */}
      <Band
        ground="paper"
        size={user ? "sm" : "lg"}
        className={cn(user && "bg-story-cream lg:bg-story-paper")}
      >
        {/* Signposting for a first-time reader; 148px of it for a member who
            opened the feed to read the feed. The compact page head above has
            already said what this is. */}
        {!user && (
          <SectionHead
            kicker="The stream"
            title="Every carton, in the order it was opened"
            lede={isMobileOrTablet ? undefined : "No filters, no curation — this is what the community is actually drinking, right now."}
            size="md"
          />
        )}

        <div className={user ? "" : "mt-8"}>
          <FeedContent
            items={feedItems}
            isLoading={isLoading}
            isAuthenticated={!!user}
            variant={isMobileOrTablet ? "mobile" : "desktop"}
          />
        </div>
      </Band>
    </StoryLayout>
  );
};

export default Feed;
