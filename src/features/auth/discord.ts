"use client";

import { createClient } from "@/lib/supabase/client";
import { getAuthCallbackUrl } from "@/lib/site-url";

export async function signInWithDiscord(): Promise<{ error?: string }> {
  const supabase = createClient();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: {
      redirectTo: getAuthCallbackUrl(undefined, "/dashboard"),
      scopes: "identify email",
    },
  });

  if (error) return { error: error.message };
  return {};
}
