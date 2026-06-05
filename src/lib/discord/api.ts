import { getDiscordBotToken } from "@/lib/env";

export interface DiscordGuildMember {
  user: { id: string };
  roles: string[];
}

export async function fetchDiscordGuildMember(
  discordGuildId: string,
  discordUserId: string
): Promise<DiscordGuildMember | null> {
  const token = getDiscordBotToken();
  if (!token) {
    throw new Error("DISCORD_BOT_TOKEN is not configured");
  }

  const res = await fetch(
    `https://discord.com/api/v10/guilds/${discordGuildId}/members/${discordUserId}`,
    {
      headers: { Authorization: `Bot ${token}` },
      cache: "no-store",
    }
  );

  if (res.status === 404) return null;

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Discord API ${res.status}: ${body}`);
  }

  return res.json() as Promise<DiscordGuildMember>;
}

export function getDiscordBotInviteUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    permissions: "0",
    scope: "bot applications.commands",
  });
  return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
}
