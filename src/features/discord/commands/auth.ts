import type { GuildDiscordConfig } from "@/lib/discord/types";
import type { DiscordInteraction } from "@/lib/discord/types";

export function getCallerRoles(interaction: DiscordInteraction): string[] {
  return interaction.member?.roles ?? [];
}

export function isOfficerOrLeader(
  config: GuildDiscordConfig,
  roles: string[]
): boolean {
  if (
    config.discord_leader_role_id &&
    roles.includes(config.discord_leader_role_id)
  ) {
    return true;
  }
  if (
    config.discord_officer_role_id &&
    roles.includes(config.discord_officer_role_id)
  ) {
    return true;
  }
  return false;
}
