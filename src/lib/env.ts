export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export function getDiscordBotToken(): string | null {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  return token || null;
}

export function getDiscordClientId(): string | null {
  const id =
    process.env.DISCORD_CLIENT_ID?.trim() ??
    process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID?.trim();
  return id || null;
}

export function isDiscordVerificationConfigured(): boolean {
  return !!getDiscordBotToken();
}
