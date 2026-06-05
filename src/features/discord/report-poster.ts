import {
  buildDragonArenaUploadEmbeds,
  buildGuildFestUploadEmbeds,
  buildHuntsUploadEmbeds,
  buildKvkUploadEmbeds,
  buildStatsUploadEmbeds,
  eventUploadPing,
  huntsUploadPing,
  statsUploadPing,
} from "@/features/discord/embeds/upload-reports";
import {
  getDragonArenaForGuild,
  getGuildFestForGuild,
  getKvkForGuild,
  getMonsterHuntsForGuild,
  getWeeklyStatsForGuild,
} from "@/features/discord/queries";
import { postDiscordChannelPayload } from "@/lib/discord/api";
import { isDiscordVerificationConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { UploadType } from "@/features/uploads/types";

export interface DiscordPostResult {
  posted: boolean;
  skipped?: boolean;
  error?: string;
  messageId?: string;
}

const AUTO_POST_TYPES: UploadType[] = [
  "weekly_stats",
  "monster_hunts",
  "guild_fest",
  "dragon_arena",
  "kvk",
];

async function getDiscordReportConfig(guildId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("guild_settings")
    .select(
      "discord_report_channel_id, discord_auto_post_reports, discord_officer_role_id"
    )
    .eq("guild_id", guildId)
    .single();

  return data;
}

export async function postDiscordUploadReport(
  guildId: string,
  guildName: string,
  guildTag: string,
  uploadType: UploadType,
  weekStart: string
): Promise<DiscordPostResult> {
  if (!AUTO_POST_TYPES.includes(uploadType)) {
    return { posted: false, skipped: true };
  }

  if (!isDiscordVerificationConfigured()) {
    return { posted: false, skipped: true, error: "DISCORD_BOT_TOKEN not set" };
  }

  const config = await getDiscordReportConfig(guildId);
  if (!config?.discord_auto_post_reports) {
    return { posted: false, skipped: true };
  }

  if (!config.discord_report_channel_id) {
    return {
      posted: false,
      skipped: true,
      error: "Discord report channel not configured",
    };
  }

  try {
    let embeds;
    let content: string | undefined;

    switch (uploadType) {
      case "weekly_stats": {
        const [summary, hunts] = await Promise.all([
          getWeeklyStatsForGuild(guildId, weekStart),
          getMonsterHuntsForGuild(guildId, weekStart),
        ]);
        if (!summary) return { posted: false, error: "No stats data" };
        embeds = buildStatsUploadEmbeds(guildTag, guildName, summary, hunts);
        content = statsUploadPing(
          config.discord_officer_role_id,
          hunts?.failedCount
        );
        break;
      }
      case "monster_hunts": {
        const summary = await getMonsterHuntsForGuild(guildId, weekStart);
        if (!summary) return { posted: false, error: "No hunt data" };
        embeds = buildHuntsUploadEmbeds(guildTag, guildName, summary);
        content = huntsUploadPing(
          config.discord_officer_role_id,
          summary.failedCount
        );
        break;
      }
      case "guild_fest": {
        const summary = await getGuildFestForGuild(guildId, weekStart);
        if (!summary) return { posted: false, error: "No guild fest data" };
        embeds = buildGuildFestUploadEmbeds(guildTag, guildName, summary);
        content = eventUploadPing(
          config.discord_officer_role_id,
          "Guild Fest"
        );
        break;
      }
      case "dragon_arena": {
        const summary = await getDragonArenaForGuild(guildId, weekStart);
        if (!summary) return { posted: false, error: "No dragon arena data" };
        embeds = buildDragonArenaUploadEmbeds(guildTag, guildName, summary);
        content = eventUploadPing(
          config.discord_officer_role_id,
          "Dragon Arena"
        );
        break;
      }
      case "kvk": {
        const summary = await getKvkForGuild(guildId, weekStart);
        if (!summary) return { posted: false, error: "No KvK data" };
        embeds = buildKvkUploadEmbeds(guildTag, guildName, summary);
        content = eventUploadPing(config.discord_officer_role_id, "KvK");
        break;
      }
      default:
        return { posted: false, skipped: true };
    }

    const message = await postDiscordChannelPayload(
      config.discord_report_channel_id,
      { content, embeds }
    );
    return { posted: true, messageId: message.id };
  } catch (error) {
    return {
      posted: false,
      error: error instanceof Error ? error.message : "Discord post failed",
    };
  }
}
