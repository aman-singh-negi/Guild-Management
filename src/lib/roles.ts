import type { GuildRole } from "@/types/database";

export function canManageGuild(role: GuildRole): boolean {
  return role === "guild_leader" || role === "officer";
}
