import type { GuildRole } from "@/types/database";
import type {
  DiscordAccessConfig,
  DiscordMembershipResult,
} from "@/types/discord";
import { fetchDiscordGuildMember } from "./api";

export function isDiscordVerificationRequired(
  config: DiscordAccessConfig
): boolean {
  return (
    config.verificationEnabled &&
    !!config.discordGuildId &&
    (!!config.officerRoleId || !!config.leaderRoleId)
  );
}

export function resolveGuildRoleFromDiscordRoles(
  discordRoles: string[],
  config: DiscordAccessConfig
): GuildRole | null {
  if (config.leaderRoleId && discordRoles.includes(config.leaderRoleId)) {
    return "guild_leader";
  }
  if (config.officerRoleId && discordRoles.includes(config.officerRoleId)) {
    return "officer";
  }
  return null;
}

export async function verifyDiscordGuildMembership(
  discordUserId: string,
  config: DiscordAccessConfig
): Promise<DiscordMembershipResult> {
  if (!isDiscordVerificationRequired(config)) {
    return {
      verified: false,
      member: false,
      roles: [],
      message: "Discord verification is not configured for this guild",
    };
  }

  if (!config.discordGuildId) {
    return {
      verified: false,
      member: false,
      roles: [],
      message: "Discord server ID is missing",
    };
  }

  try {
    const member = await fetchDiscordGuildMember(
      config.discordGuildId,
      discordUserId
    );

    if (!member) {
      return {
        verified: true,
        member: false,
        roles: [],
        message: "User is not in the configured Discord server",
      };
    }

    const appRole = resolveGuildRoleFromDiscordRoles(member.roles, config);

    return {
      verified: true,
      member: true,
      roles: member.roles,
      message: appRole
        ? `Matched app role: ${appRole}`
        : "User is in the server but does not have an officer or leader role",
    };
  } catch (error) {
    return {
      verified: false,
      member: false,
      roles: [],
      message:
        error instanceof Error ? error.message : "Discord verification failed",
    };
  }
}
