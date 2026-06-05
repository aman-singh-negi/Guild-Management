"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    try {
      const supabase = createClient();

      supabase.auth.getSession().then(({ data: { session } }) => {
        setState({ user: session?.user ?? null, session, loading: false });
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setState({ user: session?.user ?? null, session, loading: false });
      });

      return () => subscription.unsubscribe();
    } catch {
      setState({ user: null, session: null, loading: false });
      return;
    }
  }, []);

  return state;
}
