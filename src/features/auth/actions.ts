"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { extractDiscordProfile, syncDiscordProfile } from "./discord-profile";
import type { DiscordProfile } from "@/types/discord";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function getDiscordProfile(): Promise<DiscordProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  return extractDiscordProfile(user);
}

export async function refreshDiscordProfile(): Promise<DiscordProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  await syncDiscordProfile(supabase, user);
  return extractDiscordProfile(user);
}
