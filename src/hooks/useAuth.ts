"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { extractDiscordProfile } from "@/features/auth/discord-profile";
import type { DiscordProfile } from "@/types/discord";
import type { Session, User } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  discord: DiscordProfile;
  loading: boolean;
}

const emptyDiscord: DiscordProfile = {
  id: null,
  username: null,
  avatarUrl: null,
  displayName: null,
};

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    discord: emptyDiscord,
    loading: true,
  });

  useEffect(() => {
    try {
      const supabase = createClient();

      const applySession = (session: Session | null) => {
        const user = session?.user ?? null;
        setState({
          user,
          session,
          discord: extractDiscordProfile(user),
          loading: false,
        });
      };

      supabase.auth.getSession().then(({ data: { session } }) => {
        applySession(session);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        applySession(session);
      });

      return () => subscription.unsubscribe();
    } catch {
      setState({
        user: null,
        session: null,
        discord: emptyDiscord,
        loading: false,
      });
    }
  }, []);

  return state;
}
