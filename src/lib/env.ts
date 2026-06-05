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

export function getDiscordPublicKey(): string | null {
  const key = process.env.DISCORD_PUBLIC_KEY?.trim();
  return key || null;
}

export function getDiscordApplicationId(): string | null {
  const id = process.env.DISCORD_APPLICATION_ID?.trim();
  if (id) return id;

  const token = getDiscordBotToken();
  if (!token) return null;

  const part = token.split(".")[0];
  if (!part) return null;

  try {
    return Buffer.from(part, "base64").toString("utf8");
  } catch {
    return null;
  }
}

export function isDiscordVerificationConfigured(): boolean {
  return !!getDiscordBotToken();
}

export function isDiscordBotFullyConfigured(): boolean {
  return !!(
    getDiscordBotToken() &&
    getDiscordPublicKey() &&
    getDiscordApplicationId()
  );
}
