import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  Kicker,
  StoryButton,
  STORY_ALERT_ACTION_CLASS,
  STORY_ALERT_CANCEL_CLASS,
  STORY_DIALOG_SURFACE,
} from "@/components/story";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const CONFIRM_WORD = "delete";

/** Both buckets keep a member's files under a folder named after their id. */
const BUCKETS = ["milk-pictures", "avatars"] as const;

/**
 * Empty the member's own folders. storage.objects refuses direct deletes, so
 * the database function cannot do this part; the owner's delete policy on each
 * bucket allows it from here. Best effort: whatever survives has no rating
 * pointing at it any more, and the orphan-photo prune picks it up.
 */
async function removeOwnFiles(userId: string) {
  for (const bucket of BUCKETS) {
    for (;;) {
      const { data, error } = await supabase.storage.from(bucket).list(userId, { limit: 1000 });
      if (error || !data || data.length === 0) break;
      const paths = data.map((file) => `${userId}/${file.name}`);
      const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
      if (removeError || data.length < 1000) break;
    }
  }
}

/**
 * The way out. Deletes the account and everything posted with it — ratings,
 * photos, comments, likes — through `delete_own_account()`.
 *
 * Typed confirmation rather than a single click: this is the only button on
 * the site that cannot be undone by anyone, us included.
 */
export default function DeleteAccountSettings() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const confirmed = typed.trim().toLowerCase() === CONFIRM_WORD;

  const handleDelete = async () => {
    if (!confirmed) return;
    setDeleting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      await removeOwnFiles(user.id);

      // Not in the generated types until `npm run types:gen` runs after the
      // migration reaches production.
      const { error } = await (supabase.rpc as unknown as (fn: string) => ReturnType<typeof supabase.rpc>)(
        "delete_own_account",
      );
      if (error) throw error;

      // The session no longer exists on the server; clear it here too.
      await supabase.auth.signOut({ scope: "local" });
      toast({
        title: "Your account is deleted",
        description: "Everything you posted has been removed. Thanks for rating with us.",
      });
      navigate("/");
    } catch (error: unknown) {
      const err = error as Error;
      toast({
        title: "Could not delete your account",
        description: err.message,
        variant: "destructive",
      });
      setDeleting(false);
    }
  };

  return (
    <>
      <StoryButton tone="outline" size="md" onClick={() => setOpen(true)} className="text-story-amber-dark">
        <Trash2 className="mr-2 h-4 w-4" />
        Delete account
      </StoryButton>

      {/* An AlertDialog, not a StoryDialog: a stray click outside must not
          close it, and it must not be mistaken for an everyday form. */}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (deleting) return;
          setOpen(next);
          if (!next) setTyped("");
        }}
      >
        <AlertDialogContent className={`${STORY_DIALOG_SURFACE} sm:max-w-md`}>
          <header className="text-left">
            <Kicker>Delete your account</Kicker>
            <AlertDialogTitle className="story-display pt-3 text-[1.75rem] leading-tight text-story-ink">
              This cannot be undone
            </AlertDialogTitle>
            <AlertDialogDescription className="mt-3 text-[0.9375rem] leading-relaxed text-story-muted">
              Your account goes, and so does everything you posted: your ratings and their photos, your comments and
              your likes. Comments other people left on your ratings go with them. We cannot bring any of it back.
            </AlertDialogDescription>
          </header>

          <div className="mt-5">
            <label htmlFor="confirm-delete" className="mb-1.5 block text-[0.8125rem] font-bold text-story-ink-2">
              Type “{CONFIRM_WORD}” to confirm
            </label>
            <Input
              id="confirm-delete"
              autoComplete="off"
              autoCapitalize="none"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={deleting}
            />
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <AlertDialogCancel disabled={deleting} className={STORY_ALERT_CANCEL_CLASS}>
              Keep my account
            </AlertDialogCancel>
            {/* A plain button, not AlertDialogAction: that closes the dialog on
                click, before the delete has finished or failed. */}
            <button
              type="button"
              onClick={handleDelete}
              disabled={!confirmed || deleting}
              className={`${STORY_ALERT_ACTION_CLASS} bg-story-amber-dark disabled:pointer-events-none disabled:opacity-50`}
            >
              {deleting ? "Deleting…" : "Delete my account"}
            </button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
