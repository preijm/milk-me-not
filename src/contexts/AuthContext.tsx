/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /**
   * False until the initial getSession() has resolved. `user` is null before
   * that point regardless of whether a session exists, so anything that turns
   * a null user into a redirect must wait for this rather than reading
   * `loading` — which starts false so the header doesn't flash on every load.
   */
  initialized: boolean;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false); // Start with false to prevent flash
  const [initialized, setInitialized] = useState(false);
  const { toast } = useToast();

  const refreshAuth = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) throw error;
      
      setSession(session);
      setUser(session?.user ?? null);
    } catch (error: any) {
      console.error('Auth refresh error:', error);
      setSession(null);
      setUser(null);
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      setSession(null);
      setUser(null);
    } catch (error: any) {
      console.error('Sign out error:', error);
      toast({
        title: "Error signing out",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    // Runs once, on mount, and its cleanup runs once, on unmount. It must not
    // depend on `initialized`: React runs the cleanup whenever a dependency
    // changes, so that unsubscribed the listener below the moment the
    // bootstrap finished, and nothing heard a later sign-out or expiry.
    // Marks the start of the async auth bootstrap kicked off just below. There
    // is nothing to derive this from — it is the act of starting work, not a
    // fact about props, so it belongs in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    
    // If the URL contains a recovery hash, mark recovery mode early.
    // (Some environments provide access_token but an empty refresh_token; event may not fire.)
    try {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const type = hashParams.get('type');
      const accessToken = hashParams.get('access_token');
      if (type === 'recovery' && accessToken) {
        sessionStorage.setItem('passwordRecoveryMode', 'true');
        sessionStorage.setItem('passwordRecoveryAccessToken', accessToken);
      }
    } catch {
      // ignore
    }

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // Handle password recovery event - store flag in sessionStorage
        if (event === 'PASSWORD_RECOVERY') {
          sessionStorage.setItem('passwordRecoveryMode', 'true');
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (event === 'SIGNED_OUT') {
          setSession(null);
          setUser(null);
          // Clear recovery mode on sign out
          sessionStorage.removeItem('passwordRecoveryMode');
          sessionStorage.removeItem('passwordRecoveryAccessToken');
        }
      }
    );

    // THEN check for existing session
    refreshAuth().finally(() => {
      setLoading(false);
      setInitialized(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const value = {
    user,
    session,
    loading,
    initialized,
    signOut,
    refreshAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};