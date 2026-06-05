export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: DiscordEmbedField[];
  footer?: { text: string };
  timestamp?: string;
}

export interface DiscordInteraction {
  id: string;
  type: number;
  data?: {
    id: string;
    name: string;
    options?: DiscordInteractionOption[];
  };
  guild_id?: string;
  channel_id?: string;
  member?: {
    user: { id: string; username: string };
    roles: string[];
  };
  user?: {
    id: string;
    username: string;
  };
}

export interface DiscordInteractionOption {
  name: string;
  type: number;
  value?: string | number;
  focused?: boolean;
  options?: DiscordInteractionOption[];
}

export interface DiscordInteractionResponse {
  type: number;
  data?: {
    content?: string;
    embeds?: DiscordEmbed[];
    flags?: number;
    choices?: { name: string; value: string }[];
  };
}

export const InteractionType = {
  PING: 1,
  APPLICATION_COMMAND: 2,
} as const;

export const InteractionResponseType = {
  PONG: 1,
  CHANNEL_MESSAGE_WITH_SOURCE: 4,
} as const;

export const MessageFlags = {
  EPHEMERAL: 64,
} as const;

export interface GuildDiscordConfig {
  guild_id: string;
  guild_name: string;
  guild_tag: string;
  discord_guild_id: string;
  discord_officer_role_id: string | null;
  discord_leader_role_id: string | null;
  discord_report_channel_id: string | null;
  discord_auto_post_reports: boolean;
  minimum_hunts: number;
}
