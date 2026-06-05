import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isDiscordVerificationRequired,
  resolveGuildRoleFromDiscordRoles,
  verifyDiscordGuildMembership,
} from "@/lib/discord/access";
import { fetchDiscordGuildMember } from "@/lib/discord/api";
import { isDiscordVerificationConfigured } from "@/lib/env";
import type { GuildRole } from "@/types/database";
import type { DiscordAccessConfig } from "@/types/discord";

interface VerifiedGuildConfig {
  guild_id: string;
  discord_guild_id: string;
  discord_officer_role_id: string | null;
  discord_leader_role_id: string | null;
}

export interface DiscordGuildSyncResult {
  synced: number;
  granted: string[];
  revoked: string[];
  skipped: boolean;
  error?: string;
}

export async function syncDiscordGuildAccess(
  supabase: SupabaseClient,
  discordUserId: string | null
): Promise<DiscordGuildSyncResult> {
  if (!discordUserId) {
    return { synced: 0, granted: [], revoked: [], skipped: true };
  }

  if (!isDiscordVerificationConfigured()) {
    return { synced: 0, granted: [], revoked: [], skipped: true };
  }

  const { data: configs, error: listError } = await supabase.rpc(
    "list_discord_verified_guilds"
  );

  if (listError) {
    if (
      listError.message.includes("function") ||
      listError.code === "PGRST202"
    ) {
      return {
        synced: 0,
        granted: [],
        revoked: [],
        skipped: true,
        error: "Run migration 005_discord_verification.sql in Supabase",
      };
    }
    return {
      synced: 0,
      granted: [],
      revoked: [],
      skipped: false,
      error: listError.message,
    };
  }

  const guildConfigs = (configs ?? []) as VerifiedGuildConfig[];
  if (guildConfigs.length === 0) {
    return { synced: 0, granted: [], revoked: [], skipped: false };
  }

  const granted: string[] = [];
  const revoked: string[] = [];

  for (const row of guildConfigs) {
    const config: DiscordAccessConfig = {
      discordGuildId: row.discord_guild_id,
      officerRoleId: row.discord_officer_role_id,
      leaderRoleId: row.discord_leader_role_id,
      verificationEnabled: true,
    };

    if (!isDiscordVerificationRequired(config)) continue;

    try {
      const member = await fetchDiscordGuildMember(
        row.discord_guild_id,
        discordUserId
      );

      const appRole: GuildRole | null = member
        ? resolveGuildRoleFromDiscordRoles(member.roles, config)
        : null;

      if (appRole) {
        const { error } = await supabase.rpc("sync_discord_guild_membership", {
          p_guild_id: row.guild_id,
          p_role: appRole,
        });
        if (error) throw error;
        granted.push(row.guild_id);
      } else {
        const { error } = await supabase.rpc("sync_discord_guild_membership", {
          p_guild_id: row.guild_id,
          p_role: null,
        });
        if (error) throw error;
        revoked.push(row.guild_id);
      }
    } catch (err) {
      console.error(
        `Discord sync failed for guild ${row.guild_id}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return {
    synced: granted.length + revoked.length,
    granted,
    revoked,
    skipped: false,
  };
}

export async function testDiscordVerificationForGuild(
  supabase: SupabaseClient,
  guildId: string,
  discordUserId: string,
  config: DiscordAccessConfig
) {
  const result = await verifyDiscordGuildMembership(discordUserId, config);

  if (!result.verified) {
    return { error: result.message ?? "Verification failed" };
  }

  if (!result.member) {
    return { error: result.message ?? "Not in Discord server" };
  }

  const appRole = resolveGuildRoleFromDiscordRoles(result.roles, config);
  if (!appRole) {
    return {
      error:
        result.message ??
        "You are in the server but do not have the configured officer or leader role",
    };
  }

  const { error } = await supabase.rpc("sync_discord_guild_membership", {
    p_guild_id: guildId,
    p_role: appRole,
  });

  if (error) return { error: error.message };

  return { success: true, role: appRole, message: result.message };
}
