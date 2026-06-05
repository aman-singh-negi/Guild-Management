import type {
  DiscordAccessConfig,
  DiscordMembershipResult,
} from "@/types/discord";

/**
 * Future: verify a Discord user belongs to the configured server
 * and holds an officer/leader role.
 *
 * Implementation will call the Discord API with a bot token and
 * compare role IDs against guild_settings.discord_* fields.
 */
export async function verifyDiscordGuildMembership(
  _discordUserId: string,
  _config: DiscordAccessConfig
): Promise<DiscordMembershipResult> {
  // TODO: Implement Discord API membership + role check
  return {
    verified: true,
    member: true,
    roles: [],
    message: "Discord verification not yet enforced",
  };
}

export function isDiscordVerificationRequired(
  config: DiscordAccessConfig
): boolean {
  return (
    config.verificationEnabled &&
    !!config.discordGuildId &&
    (!!config.officerRoleId || !!config.leaderRoleId)
  );
}
