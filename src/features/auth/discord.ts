"use client";

import { createClient } from "@/lib/supabase/client";

export async function signInWithDiscord(): Promise<{ error?: string }> {
  const supabase = createClient();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "discord",
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=/dashboard`,
    },
  });

  if (error) return { error: error.message };
  return {};
}
