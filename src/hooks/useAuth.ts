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
    let mounted = true;
    let subscription: { unsubscribe: () => void } | undefined;

    const applySession = (session: Session | null) => {
      if (!mounted) return;
      const user = session?.user ?? null;
      setState({
        user,
        session,
        discord: extractDiscordProfile(user),
        loading: false,
      });
    };

    void (async () => {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        applySession(session);

        const {
          data: { subscription: authSubscription },
        } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          applySession(nextSession);
        });
        subscription = authSubscription;
      } catch {
        applySession(null);
      }
    })();

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  return state;
}
