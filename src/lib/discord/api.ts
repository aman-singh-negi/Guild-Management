import type { DiscordEmbed } from "@/lib/discord/types";
import { getDiscordApplicationId, getDiscordBotToken } from "@/lib/env";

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

/** View Channels (1024) + Send Messages (2048) */
const BOT_PERMISSIONS = "3072";

export function getDiscordBotInviteUrl(clientId: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    permissions: BOT_PERMISSIONS,
    scope: "bot applications.commands",
  });
  return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
}

export interface DiscordMessage {
  id: string;
}

export interface DiscordMessagePayload {
  content?: string;
  embeds?: DiscordEmbed[];
}

export async function postDiscordChannelMessage(
  channelId: string,
  content: string
): Promise<DiscordMessage> {
  return postDiscordChannelPayload(channelId, { content });
}

export async function postDiscordChannelPayload(
  channelId: string,
  payload: DiscordMessagePayload
): Promise<DiscordMessage> {
  const token = getDiscordBotToken();
  if (!token) {
    throw new Error("DISCORD_BOT_TOKEN is not configured");
  }

  if (payload.content && payload.content.length > 2000) {
    throw new Error("Discord message content exceeds 2000 character limit");
  }

  const res = await fetch(
    `https://discord.com/api/v10/channels/${channelId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        allowed_mentions: { parse: [], roles: payload.content?.includes("<@&") ? extractRoleMentions(payload.content) : [] },
      }),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Discord API ${res.status}: ${body}`);
  }

  return res.json() as Promise<DiscordMessage>;
}

function extractRoleMentions(content: string): string[] {
  const matches = content.match(/<@&(\d+)>/g) ?? [];
  return matches.map((m) => m.replace(/<@&|>/g, ""));
}

export async function registerDiscordSlashCommands(
  commands: Record<string, unknown>[]
): Promise<void> {
  const token = getDiscordBotToken();
  const appId = getDiscordApplicationId();
  if (!token || !appId) {
    throw new Error("DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID required");
  }

  const res = await fetch(
    `https://discord.com/api/v10/applications/${appId}/commands`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to register commands: ${res.status} ${body}`);
  }
}
