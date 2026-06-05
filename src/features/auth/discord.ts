"use client";

import { createClient } from "@/lib/supabase/client";

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function signInWithDiscord(): Promise<{ error?: string }> {
  const supabase = createClient();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/dashboard`,
      scopes: "identify email",
    },
  });

  if (error) return { error: error.message };
  return {};
}
