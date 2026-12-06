import { Link, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { StoryAppLayout } from "@/components/story/StoryAppLayout";
import { ArrowRight, StoryButton } from "@/components/story/primitives";
import { SECONDARY_LINKS } from "@/components/story/memberNav";
import ProfileSettings from "@/components/settings/ProfileSettings";
import CountrySettings from "@/components/settings/CountrySettings";
import SecuritySettings from "@/components/settings/SecuritySettings";
import NotificationSettings from "@/components/settings/NotificationSettings";
import TwoFactorSettings from "@/components/settings/TwoFactorSettings";
import DeleteAccountSettings from "@/components/settings/DeleteAccountSettings";
import { useAdminCheck } from "@/hooks/useAdminCheck";
import { cn } from "@/lib/utils";

const Section = ({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
  className?: string;
}) => (
  <section className={cn("story-hairline rounded-2xl bg-white p-5 sm:p-6", className)}>
    <h2 className="story-serif text-[1.05rem] font-bold text-story-ink">{title}</h2>
    <p className="mt-0.5 text-[0.8125rem] text-story-muted">{hint}</p>
    <div className="mt-5">{children}</div>
  </section>
);

/**
 * Everything an account is, on one page.
 *
 * There are six settings here — a name, a picture, a default country, a
 * password and three email toggles — and they had been wrapped in three
 * parallel presentations of the same thing: tabs on desktop, a tapped menu of
 * modal dialogs on phones, and a second set of /account/* pages behind their
 * own sidebar. Roughly 1,200 lines of packaging, and a reader who could not
 * tell which of the three they were supposed to be using.
 *
 * Six settings is a short page. The section components below already own their
 * own state and saving, so stacking them needs no tabs, no dialogs and no
 * navigation to move between them.
 */
const Account = () => {
  const navigate = useNavigate();
  const { data: isAdmin } = useAdminCheck();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <StoryAppLayout title="Settings">
      <div className="space-y-4">
        <Section title="You" hint="How you appear on every rating you leave.">
          <ProfileSettings />
        </Section>

        <Section title="Where you shop" hint="Pre-selected when you rate something new.">
          <CountrySettings />
        </Section>

        <Section title="Password" hint="Change it whenever you like.">
          <SecuritySettings />
        </Section>

        {/* Admins only, and optional. Supabase has no backup codes, so a lost
            phone is a manual reset — fine for two admins, not for everyone. */}
        {isAdmin && (
          <Section title="Two-step sign-in" hint="Optional. A code from your phone on top of your password.">
            <TwoFactorSettings />
          </Section>
        )}

        {/* Not "Email": nothing in this project sends any. These two toggles
            are honoured by database triggers that decide whether a row lands
            in the notifications table at all. A third, Newsletters, was a
            column nothing ever read. */}
        <Section title="Notifications" hint="What reaches you on the site.">
          <NotificationSettings />
        </Section>

        {/* These used to live only in a mobile drawer and the public footer, so
            a signed-in reader on a phone reached help through a hamburger that
            existed for nothing else. This page is where someone already goes
            looking for the occasional thing.
            Phones only: from `lg` up the header and the member footer already
            carry every one of these links, so here they were a third copy. */}
        <Section
          title="Help and the project"
          hint="How the scores work, who we are, and how to reach us."
          className="lg:hidden"
        >
          <ul className="-my-2 divide-y divide-story-ink/7">
            {SECONDARY_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="group flex items-center justify-between gap-3 py-3 text-[0.9375rem] font-bold text-story-ink no-underline transition-colors hover:text-story-green-dark"
                >
                  {link.label}
                  <ArrowRight className="h-4 w-4 shrink-0 text-story-muted-2 transition-colors group-hover:text-story-green-dark" />
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        {/* Admins are refused by delete_own_account(), so they are not offered
            a button that can only fail. */}
        {isAdmin === false && (
          <Section title="Leave Milk Me Not" hint="Delete your account and everything you posted.">
            <DeleteAccountSettings />
          </Section>
        )}

        <StoryButton tone="outline" onClick={handleLogout} className="w-full sm:w-auto">
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </StoryButton>
      </div>
    </StoryAppLayout>
  );
};

export default Account;
