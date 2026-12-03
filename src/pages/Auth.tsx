import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Seo } from "@/components/Seo";
import AuthForm from "@/components/auth/AuthForm";
import ResetPasswordDialog from "@/components/auth/ResetPasswordDialog";
import EmailConfirmationPending from "@/components/auth/EmailConfirmationPending";
import PasswordResetForm from "@/components/auth/PasswordResetForm";
import { useAuthFlow } from "@/hooks/useAuthFlow";
import { useAuth } from "@/contexts/AuthContext";
import { useStoryHome, type HomeStory } from "@/components/home/useStoryHome";
import { peekPendingRating } from "@/lib/pendingRating";
import { useRecentPhotoRatings } from "@/hooks/useRecentPhotoRatings";
import { RatingTile } from "@/components/product/RatingTile";
import logoImg from "@/assets/logo-96.png";
import { Display, DropList, Kicker, MilkDrop, StoryHeader } from "@/components/story";

/**
 * The community in one line: "4,812 ratings of 236 milks from 80 brands".
 *
 * It was three figures in a row, which read as a dashboard and, while the
 * numbers loaded, as three zeros. Nothing shows until there is something to
 * count.
 */
const Proof = ({
  data,
  quiet = false,
  className = "",
}: {
  data: HomeStory | undefined;
  quiet?: boolean;
  className?: string;
}) => {
  if (!data?.totalRatings) return null;
  const n = (v: number) => v.toLocaleString("en");
  // Quiet: a caption under the rating tiles, the same weight as the tiles' own
  // meta line, so it backs the photos up instead of competing with them.
  const strong = quiet ? "font-bold text-story-ink-2" : "story-num text-story-ink";
  return (
    <p
      className={
        (quiet
          ? "text-[0.8125rem] leading-snug text-story-muted "
          : "max-w-md text-[1.0625rem] leading-snug text-story-ink-2 ") + className
      }
    >
      <strong className={strong}>{n(data.totalRatings)} ratings</strong> of{" "}
      <strong className={strong}>{n(data.products)} milks</strong> from{" "}
      <strong className={strong}>{n(data.brands)} brands</strong>. No brand has ever paid for a point.
    </p>
  );
};

/**
 * Every call to action on the site lands here, so this page is the last beat of
 * the pitch rather than a detour away from it. The form is one half; the other
 * half keeps saying what they are joining and what happens next.
 *
 * It deliberately does not use StoryLayout: the shared footer ends with a
 * "start rating" band and the sticky mobile bar carries the same ask, and
 * pointing a visitor at the rating flow while they are filling in the form to
 * reach it is noise.
 *
 * It carries no footer of its own either. The hand-rolled one here listed Home,
 * Scoreboard, About and Contact — three of which the header already offers, and
 * all four of which are exits from the single form this page exists to get
 * completed. ResetPassword, the sibling with this same layout, has none.
 */
const Auth = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [emailPending, setEmailPending] = useState<string | null>(null);
  // "Start rating" lands here holding /add as its destination. Most people who
  // press it have no account yet, so it opens on sign-up and says what comes
  // next; "Log in" in the header still opens the login tab.
  const navState = location.state as { mode?: string; from?: string } | null;
  const toRate = navState?.from === "/add";
  const [isLogin, setIsLogin] = useState(() =>
    navState?.mode ? navState.mode !== "signup" : !toRate,
  );
  const { data } = useStoryHome();
  const { data: recent = [] } = useRecentPhotoRatings();

  // Someone who scanned a shelf QR has a product waiting on the other side of
  // this form. Saying so is the difference between a detour and a step.
  const [pending] = useState(() => peekPendingRating());

  const {
    isPasswordReset,
    isEmailConfirmed,
    isEmailPending,
    userEmail,
    isResetting,
    setIsEmailConfirmed,
    setIsEmailPending,
    handlePasswordUpdate,
  } = useAuthFlow();

  // Open on the tab the caller asked for. Wrapped in a seen-check rather than an
  // effect so the right tab is on screen from the first paint — the effect
  // version flashed the login form before switching to signup.
  const [seenNavState, setSeenNavState] = useState<{ value: unknown } | null>(null);
  if (!seenNavState || seenNavState.value !== location.state) {
    setSeenNavState({ value: location.state });
    const mode = (location.state as { mode?: string } | null)?.mode;
    if (mode === "signup") setIsLogin(false);
    if (mode === "login") setIsLogin(true);
  }

  // Where a successful sign-in lands, for password and Google alike — the
  // feed is the community actually doing the thing; /results is a league
  // table, fine as a reference but a cold room to be dropped into. A pending
  // rating or a protected route still wins through location.state.from.
  //
  // Centralized here rather than in useAuthOperations because the Google
  // button leaves the page and comes back as a fresh navigation: any
  // location.state is long gone by the time the session shows up, so this
  // effect firing on `user` becoming truthy is the only thing that catches
  // the OAuth return trip. Recovery mode also carries a session, so it's
  // excluded or a password-reset link would bounce someone past the form it
  // exists to show.
  useEffect(() => {
    if (!user || isPasswordReset) return;
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from || "/feed", { replace: true });
  }, [user, isPasswordReset, location.state, navigate]);

  const shouldShowEmailPending = emailPending || isEmailPending;
  const pendingEmail = emailPending || userEmail;

  // The left column carries one piece of evidence, not four. With real ratings
  // to show, the tiles are the pitch and the community figures become their
  // caption; the bullet list and the standalone figures only stand in when
  // there are no tiles (password reset, or before the ratings load). All four
  // at once — headline, tiles, bullets, figures — read as a wall.
  const showTiles = recent.length > 0 && !shouldShowEmailPending && !isPasswordReset;

  const heading = isPasswordReset
    ? { kicker: "Reset your password", lead: "New password", accent: "same milk." }
    : shouldShowEmailPending
      ? { kicker: "Almost in", lead: "Check your", accent: "inbox." }
      : toRate
        ? isLogin
          ? { kicker: "Start rating", lead: "Log in and", accent: "rate a milk." }
          : { kicker: "Start rating", lead: "Rate your first milk", accent: "in a minute." }
        : isLogin
          ? { kicker: "Welcome back", lead: "The shelf missed", accent: "your opinion." }
          : { kicker: "Join in", lead: "Rate what you", accent: "actually drank." };

  const sellPoints = isPasswordReset
    ? [
        "Pick something you have not used anywhere else.",
        "Your ratings and notes are untouched — only the password changes.",
      ]
    : toRate && !isLogin
    ? [
        "Make an account once. Google takes one tap.",
        "Then scan the carton or search for it, give it a score, done.",
        "A note and a photo are welcome, never required.",
      ]
    : isLogin
    ? [
        "Pick up where you left off — your ratings are all still there.",
        "See every individual rating and tasting note behind a score.",
        "The world map of where each carton was actually drunk.",
      ]
    : [
        "Ninety seconds per rating. No photo required.",
        "Your score joins the community average immediately.",
        "Free forever, and no brand has ever paid us a cent.",
      ];

  return (
    <div className="story-surface flex min-h-dvh flex-col overflow-x-clip">
      <Seo
        title={isLogin ? "Log in — Milk Me Not" : "Create an account — Milk Me Not"}
        description="Join the community rating every plant milk on the shelf. Free forever, no brand deals, ninety seconds per rating."
        path="/auth"
        noindex
      />
      <StoryHeader hideCta />

      <main className="flex flex-1 items-center">
        {/* On a phone the order is pitch → form → proof, so a returning visitor
            reaches the form in one screen and a new one still gets sold first.
            On desktop the pitch and proof stack in the left column beside it. */}
        <div className="mx-auto grid w-full max-w-304 items-start gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16 lg:px-10 lg:py-16">
          {/* ── The pitch ─────────────────────────────────────────────── */}
          <div className="relative order-1 lg:col-start-1 lg:row-start-1">
            {/* Pale, and clear of the headline. This drop used to be
                `text-story-green` — the same token as the accent line below it —
                so "your opinion." was green on green and effectively invisible. */}

            <div className="relative">
              <Kicker>{heading.kicker}</Kicker>
              <Display as="h1" size="xl" className="mt-4">
                {heading.lead}
                <br />
                <span className="text-story-green">{heading.accent}</span>
              </Display>

              {/* Three real ratings, photo first: what the reader is joining,
                  shown rather than described, in the space the headline left
                  empty beside the form. Each opens its product. */}
              {showTiles && (
                <div className="mt-8 max-w-136">
                  <p className="story-kicker text-story-muted-2">Rated lately</p>
                  <ul className="mt-3 grid grid-cols-3 gap-3">
                    {recent.map((r) => (
                      <RatingTile key={r.id} test={r} to={`/product/${r.product_id}`} />
                    ))}
                  </ul>
                  <Proof data={data} quiet className="mt-4" />
                </div>
              )}

              {pending?.label && (
                <p className="mt-5 inline-flex items-center gap-2.5 rounded-full bg-story-green-wash px-4 py-2 text-[0.875rem] font-bold text-story-green-dark">
                  <img src={logoImg} alt="" className="h-5 w-5 rounded object-contain" width={20} height={20} />
                  Your rating for {pending.label} is waiting
                </p>
              )}

            </div>
          </div>

          {/* ── The proof, ahead of the ask on a phone ────────────────── */}
          {/* These numbers used to appear twice on a phone: paraphrased into a
              sentence inside a black slab above the form, then again as figures
              below it. The slab was also the only dark panel on a light page —
              full-strength `bg-story-ink` is a chip and avatar colour
              everywhere else. Same figures, same component, just placed where a
              phone needs them, so the evidence still lands before the ask. */}
          {!showTiles && !!data?.totalRatings && (
            <div className="order-2 border-t border-story-ink/8 pt-5 lg:hidden">
              <Proof data={data} />
            </div>
          )}

          {/* ── The form ──────────────────────────────────────────────── */}
          {/* On the homepage's ground: the solid green disc with a drop across
              it and the small blue dot, with the form laid over them the way
              the verdict card overlaps them there. The page used to be cream
              on cream with one faint drop, and read as a different site. */}
          <div className="relative order-3 lg:col-start-2 lg:row-start-1 lg:row-span-2">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-20 hidden h-104 w-104 rounded-full bg-story-green lg:block" />
            <div aria-hidden className="pointer-events-none absolute -right-10 -top-12 hidden text-story-green-light lg:block">
              <MilkDrop size={180} variant="solid" />
            </div>
            <div aria-hidden className="pointer-events-none absolute -bottom-8 -left-10 hidden h-16 w-16 rounded-full bg-story-blue lg:block" />
          <div className="story-hairline story-lift relative rounded-3xl bg-white p-6 sm:p-8">
            {shouldShowEmailPending ? (
              <EmailConfirmationPending
                email={pendingEmail}
                onBackToLogin={() => {
                  setEmailPending(null);
                  setIsEmailPending(false);
                }}
              />
            ) : isPasswordReset ? (
              <PasswordResetForm isResetting={isResetting} onPasswordUpdate={handlePasswordUpdate} />
            ) : (
              <AuthForm
                isLogin={isLogin}
                onToggleMode={() => setIsLogin((v) => !v)}
                onForgotPassword={() => setShowResetDialog(true)}
                isEmailConfirmed={isEmailConfirmed}
                onEmailConfirmedDismiss={() => setIsEmailConfirmed(false)}
                onEmailPending={setEmailPending}
              />
            )}

            <p className="mt-6 border-t border-story-ink/8 pt-5 text-center text-[0.75rem] leading-relaxed text-story-muted-2">
              Plant milk, no spam — promise. Read{" "}
              <Link to="/faq" className="font-bold text-story-muted underline-offset-2 hover:underline">
                how ratings work
              </Link>{" "}
              first if you like.
            </p>
          </div>
          </div>
          {/* ── The proof ─────────────────────────────────────────────── */}
          {!showTiles && (
            <div className="order-4 lg:col-start-1 lg:row-start-2">
              <DropList className="max-w-md" items={sellPoints} />
              <Proof data={data} className="mt-8 hidden border-t border-story-ink/8 pt-7 lg:block" />
            </div>
          )}
        </div>
      </main>

      <ResetPasswordDialog open={showResetDialog} onOpenChange={setShowResetDialog} />
    </div>
  );
};

export default Auth;
