import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DiscordProfile } from "@/types/discord";

export function extractDiscordProfile(user: User | null): DiscordProfile {
  if (!user) {
    return { id: null, username: null, avatarUrl: null, displayName: null };
  }

  const meta = user.user_metadata ?? {};
  const identity = user.identities?.find((i) => i.provider === "discord");

  const discordId =
    identity?.id ??
    (meta.provider_id as string | undefined) ??
    (meta.sub as string | undefined) ??
    null;

  const username =
    (meta.name as string | undefined) ??
    (meta.preferred_username as string | undefined) ??
    (meta.custom_claims as { global_name?: string } | undefined)?.global_name ??
    null;

  const displayName =
    (meta.full_name as string | undefined) ??
    (meta.global_name as string | undefined) ??
    username;

  let avatarUrl = (meta.avatar_url as string | undefined) ?? null;

  // Construct CDN URL if only hash is provided
  if (!avatarUrl && discordId && meta.avatar) {
    avatarUrl = `https://cdn.discordapp.com/avatars/${discordId}/${meta.avatar}.png`;
  }

  return {
    id: discordId,
    username,
    avatarUrl,
    displayName,
  };
}

export async function syncDiscordProfile(
  supabase: SupabaseClient,
  user: User
): Promise<void> {
  const profile = extractDiscordProfile(user);

  await supabase.from("users").upsert(
    {
      id: user.id,
      email: user.email,
      discord_id: profile.id,
      discord_username: profile.username,
      discord_avatar_url: profile.avatarUrl,
      discord_display_name: profile.displayName,
    },
    { onConflict: "id" }
  );
}
