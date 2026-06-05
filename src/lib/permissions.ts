import { getActiveGuild, getUserGuilds } from "@/features/guilds/actions";
import { canManageGuild } from "@/lib/roles";
import type { GuildRole, GuildWithRole } from "@/types/database";

export { canManageGuild };

export async function getActiveMembership(): Promise<{
  guild: GuildWithRole;
  role: GuildRole;
} | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const guilds = await getUserGuilds();
  const membership = guilds.find((g) => g.id === guild.id);
  if (!membership) return null;

  return { guild: membership, role: membership.role };
}

export async function requireOfficerOrLeader() {
  const membership = await getActiveMembership();
  if (!membership) {
    throw new Error("No active guild");
  }
  if (membership.role === "member") {
    throw new Error("You do not have permission to perform this action");
  }
  return membership;
}
