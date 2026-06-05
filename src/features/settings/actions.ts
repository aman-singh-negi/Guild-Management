"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  syncDiscordGuildAccess,
  testDiscordVerificationForGuild,
} from "@/features/auth/discord-guild-sync";
import { extractDiscordProfile } from "@/features/auth/discord-profile";
import { getActiveGuild } from "@/features/guilds/actions";
import { getActiveMembership } from "@/lib/permissions";
import { isDiscordVerificationConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { GuildSettings } from "@/types/database";

const settingsSchema = z.object({
  minimum_hunts: z.coerce.number().int().min(0),
  minimum_guild_fest_points: z.coerce.number().int().min(0),
  minimum_dragon_arena_attendance: z.coerce.number().int().min(0),
  warning_limit: z.coerce.number().int().min(1).max(10),
});

const snowflakeSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || /^\d{17,20}$/.test(val), {
    message: "Must be a valid Discord snowflake ID",
  });

const discordSettingsSchema = z.object({
  discord_guild_id: snowflakeSchema,
  discord_officer_role_id: snowflakeSchema,
  discord_leader_role_id: snowflakeSchema,
  discord_report_channel_id: snowflakeSchema,
  discord_verification_enabled: z.boolean(),
  discord_auto_post_reports: z.boolean(),
});

export async function getGuildSettings(): Promise<GuildSettings | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("guild_settings")
    .select("*")
    .eq("guild_id", guild.id)
    .single();

  return data;
}

export async function updateGuildSettings(formData: FormData) {
  try {
    const membership = await getActiveMembership();
    if (!membership) return { error: "No active guild" };
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can update settings" };
    }

    const guild = membership.guild;

    const parsed = settingsSchema.safeParse({
      minimum_hunts: formData.get("minimum_hunts"),
      minimum_guild_fest_points: formData.get("minimum_guild_fest_points"),
      minimum_dragon_arena_attendance: formData.get(
        "minimum_dragon_arena_attendance"
      ),
      warning_limit: formData.get("warning_limit"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("guild_settings")
      .update(parsed.data)
      .eq("guild_id", guild.id);

    if (error) return { error: error.message };

    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/monster-hunts");
    revalidatePath("/reports");
    return { success: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Failed to update settings",
    };
  }
}

export async function updateDiscordVerificationSettings(formData: FormData) {
  try {
    const membership = await getActiveMembership();
    if (!membership) return { error: "No active guild" };
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can update Discord verification" };
    }

    const parsed = discordSettingsSchema.safeParse({
      discord_guild_id: (formData.get("discord_guild_id") as string) || "",
      discord_officer_role_id:
        (formData.get("discord_officer_role_id") as string) || "",
      discord_leader_role_id:
        (formData.get("discord_leader_role_id") as string) || "",
      discord_report_channel_id:
        (formData.get("discord_report_channel_id") as string) || "",
      discord_verification_enabled:
        formData.get("discord_verification_enabled") === "on",
      discord_auto_post_reports:
        formData.get("discord_auto_post_reports") === "on",
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const {
      discord_guild_id,
      discord_officer_role_id,
      discord_leader_role_id,
      discord_report_channel_id,
      discord_verification_enabled,
      discord_auto_post_reports,
    } = parsed.data;

    if (
      discord_verification_enabled &&
      (!discord_guild_id ||
        (!discord_officer_role_id && !discord_leader_role_id))
    ) {
      return {
        error:
          "Enable verification only after setting the server ID and at least one role ID",
      };
    }

    if (discord_verification_enabled && !isDiscordVerificationConfigured()) {
      return {
        error:
          "DISCORD_BOT_TOKEN must be set on the server before enabling verification",
      };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("guild_settings")
      .update({
        discord_guild_id: discord_guild_id || null,
        discord_officer_role_id: discord_officer_role_id || null,
        discord_leader_role_id: discord_leader_role_id || null,
        discord_report_channel_id: discord_report_channel_id || null,
        discord_verification_enabled,
        discord_auto_post_reports,
      })
      .eq("guild_id", membership.guild.id);

    if (error) return { error: error.message };

    revalidatePath("/settings");
    revalidatePath("/", "layout");
    return { success: true };
  } catch (e) {
    return {
      error:
        e instanceof Error ? e.message : "Failed to update Discord settings",
    };
  }
}

export async function syncMyDiscordAccess() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Not authenticated" };

    const profile = extractDiscordProfile(user);
    if (!profile.id) {
      return { error: "Discord account not linked" };
    }

    if (!isDiscordVerificationConfigured()) {
      return {
        error:
          "Discord bot is not configured. Add DISCORD_BOT_TOKEN to your environment.",
      };
    }

    const result = await syncDiscordGuildAccess(supabase, profile.id);

    if (result.error) return { error: result.error };

    revalidatePath("/", "layout");

    if (result.granted.length === 0 && result.revoked.length === 0) {
      return {
        success: true,
        message:
          "Sync complete. No matching Discord roles found for enabled guilds.",
      };
    }

    return {
      success: true,
      message: `Access updated: ${result.granted.length} granted, ${result.revoked.length} revoked`,
    };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Discord sync failed",
    };
  }
}

export async function testDiscordReportPost() {
  try {
    const membership = await getActiveMembership();
    if (!membership) return { error: "No active guild" };
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can test Discord posting" };
    }

    const settings = await getGuildSettings();
    if (!settings?.discord_report_channel_id) {
      return { error: "Set a report channel ID first" };
    }

    const { embedTestReport } = await import(
      "@/features/discord/embeds/commands"
    );
    const { postDiscordChannelPayload } = await import("@/lib/discord/api");

    const mention = settings.discord_officer_role_id
      ? `<@&${settings.discord_officer_role_id}>`
      : undefined;

    await postDiscordChannelPayload(settings.discord_report_channel_id, {
      content: mention,
      embeds: embedTestReport(membership.guild.tag, membership.guild.name),
    });

    return { success: true, message: "Test embed report posted to Discord" };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Failed to post test message",
    };
  }
}

export async function registerDiscordCommands() {
  try {
    const membership = await getActiveMembership();
    if (!membership) return { error: "No active guild" };
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can register slash commands" };
    }

    if (!isDiscordVerificationConfigured()) {
      return { error: "DISCORD_BOT_TOKEN is not configured" };
    }

    const { registerGuildCommanderSlashCommands } = await import(
      "@/features/discord/register-commands"
    );
    const count = await registerGuildCommanderSlashCommands();

    return {
      success: true,
      message: `Registered ${count} slash commands globally. They may take up to 1 hour to appear in Discord.`,
    };
  } catch (e) {
    return {
      error:
        e instanceof Error ? e.message : "Failed to register slash commands",
    };
  }
}

export async function testDiscordVerification() {
  try {
    const membership = await getActiveMembership();
    if (!membership) return { error: "No active guild" };

    const settings = await getGuildSettings();
    if (!settings) return { error: "Guild settings not found" };

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Not authenticated" };

    const profile = extractDiscordProfile(user);
    if (!profile.id) return { error: "Discord account not linked" };

    const result = await testDiscordVerificationForGuild(
      supabase,
      membership.guild.id,
      profile.id,
      {
        discordGuildId: settings.discord_guild_id,
        officerRoleId: settings.discord_officer_role_id,
        leaderRoleId: settings.discord_leader_role_id,
        verificationEnabled: settings.discord_verification_enabled,
      }
    );

    if (result.error) return { error: result.error };

    revalidatePath("/", "layout");
    return {
      success: true,
      message: `Verified as ${result.role}: ${result.message}`,
    };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Verification test failed",
    };
  }
}
