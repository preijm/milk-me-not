import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { StoryButton } from "@/components/story/primitives";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Save } from "lucide-react";

export default function ProfileSettings() {
  const [username, setUsername] = useState("");
  // What the database holds, so the button only wakes up once there is
  // something to save — the same rule "Update password" already follows.
  const [savedUsername, setSavedUsername] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const getProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }
      setUserId(user.id);
      setEmail(user.email ?? null);

      const { data: profile } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        setUsername(profile.username);
        setSavedUsername(profile.username);
      }
    };

    getProfile();
  }, [navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    setLoading(true);
    try {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', username)
        .neq('id', userId)
        .maybeSingle();

      if (existingUser) {
        toast({
          title: "Username taken",
          description: "Please choose a different username.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({ username })
        .eq('id', userId);

      if (error) throw error;
      setSavedUsername(username);

      toast({
        title: "Success",
        description: "Profile updated successfully.",
      });
    } catch (error: unknown) {
      const err = error as Error;
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {email && (
        <p className="mb-5 text-[0.8125rem] text-story-muted">
          Signed in as <span className="font-bold text-story-ink-2">{email}</span>
        </p>
      )}
      <form onSubmit={handleUpdateProfile} className="space-y-6">
        <div>
          <label className="mb-1.5 block text-[0.8125rem] font-bold text-story-ink-2">
            Username
          </label>
          <Input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={2}
            maxLength={30}
            pattern="^[a-zA-Z0-9_-]+$"
            title="Username can only contain letters, numbers, underscores, and hyphens"
          />
          <p className="mt-1.5 text-[0.75rem] text-story-muted-2">
            Only letters, numbers, underscores, and hyphens allowed
          </p>
        </div>

        <StoryButton type="submit" size="md" disabled={loading || username === savedUsername}>
          <Save className="w-4 h-4 mr-2" />
          {loading ? "Saving…" : "Save name"}
        </StoryButton>
      </form>
    </div>
  );
}