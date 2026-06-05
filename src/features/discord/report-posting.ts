import {
  generateDiscordHuntsLeaderboard,
  generateDiscordStatsLeaderboard,
} from "@/features/discord/messages";
import { memberPlayerName } from "@/lib/analytics/members";
import { growthDiff } from "@/lib/analytics/growth";
import { postDiscordChannelMessage } from "@/lib/discord/api";
import { isDiscordVerificationConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { UploadType } from "@/features/uploads/types";

export interface DiscordPostResult {
  posted: boolean;
  skipped?: boolean;
  error?: string;
  messageId?: string;
}

async function getDiscordReportConfig(guildId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("guild_settings")
    .select(
      "discord_guild_id, discord_report_channel_id, discord_auto_post_reports, discord_officer_role_id"
    )
    .eq("guild_id", guildId)
    .single();

  return data;
}

function roleMention(officerRoleId: string | null): string {
  if (!officerRoleId) return "";
  return `<@&${officerRoleId}> `;
}

export async function postDiscordUploadReport(
  guildId: string,
  guildName: string,
  guildTag: string,
  uploadType: Extract<UploadType, "weekly_stats" | "monster_hunts">,
  weekStart: string
): Promise<DiscordPostResult> {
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

  let content: string | null = null;

  if (uploadType === "weekly_stats") {
    const summary = await getWeeklyStatsSummaryForGuild(guildId, weekStart);
    if (!summary) {
      return { posted: false, error: "No stats data for this week" };
    }
    content = generateDiscordStatsLeaderboard(
      guildTag,
      guildName,
      weekStart,
      summary
    );
  } else if (uploadType === "monster_hunts") {
    const summary = await getMonsterHuntsSummaryForGuild(guildId, weekStart);
    if (!summary) {
      return { posted: false, error: "No hunt data for this week" };
    }
    content = generateDiscordHuntsLeaderboard(
      guildTag,
      guildName,
      weekStart,
      summary
    );
  }

  if (!content) {
    return { posted: false, error: "Unsupported upload type" };
  }

  const mention = roleMention(config.discord_officer_role_id);
  const fullContent =
    mention.length > 0 ? `${mention.trim()}\n\n${content}` : content;

  try {
    const message = await postDiscordChannelMessage(
      config.discord_report_channel_id,
      fullContent
    );
    return { posted: true, messageId: message.id };
  } catch (error) {
    return {
      posted: false,
      error: error instanceof Error ? error.message : "Discord post failed",
    };
  }
}

/** Fetch stats for a specific guild (upload context may differ from active guild cookie). */
async function getWeeklyStatsSummaryForGuild(
  guildId: string,
  weekStart: string
) {
  const supabase = await createClient();

  const { data: previousWeekRow } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guildId)
    .lt("week_start", weekStart)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: current } = await supabase
    .from("weekly_stats")
    .select("member_id, might, kills, destroyed_might, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart);

  if (!current?.length) return null;

  const prevMap = new Map<string, { might: number; kills: number; destroyed: number }>();
  if (previousWeekRow) {
    const { data: prev } = await supabase
      .from("weekly_stats")
      .select("member_id, might, kills, destroyed_might")
      .eq("guild_id", guildId)
      .eq("week_start", previousWeekRow.week_start);
    for (const row of prev ?? []) {
      prevMap.set(row.member_id, {
        might: Number(row.might),
        kills: Number(row.kills),
        destroyed: Number(row.destroyed_might),
      });
    }
  }

  const rows = current.map((row) => {
    const prev = prevMap.get(row.member_id);
    const might = Number(row.might);
    const kills = Number(row.kills);
    const destroyed = Number(row.destroyed_might);
    return {
      memberId: row.member_id,
      playerName: memberPlayerName(
        row.members as { player_name: string } | { player_name: string }[] | null
      ),
      might,
      kills,
      destroyedMight: destroyed,
      mightGrowth: prev ? growthDiff(might, prev.might) : null,
      killGrowth: prev ? growthDiff(kills, prev.kills) : null,
      destroyedGrowth: prev ? growthDiff(destroyed, prev.destroyed) : null,
    };
  });

  const totalMight = rows.reduce((s, r) => s + r.might, 0);
  const totalKills = rows.reduce((s, r) => s + r.kills, 0);
  const totalDestroyed = rows.reduce((s, r) => s + r.destroyedMight, 0);

  let mightGrowth: number | null = null;
  let killGrowth: number | null = null;
  if (previousWeekRow) {
    const prevMight = [...prevMap.values()].reduce((s, r) => s + r.might, 0);
    const prevKills = [...prevMap.values()].reduce((s, r) => s + r.kills, 0);
    mightGrowth = growthDiff(totalMight, prevMight);
    killGrowth = growthDiff(totalKills, prevKills);
  }

  return {
    weekStart,
    previousWeek: previousWeekRow?.week_start ?? null,
    totalMight,
    totalKills,
    totalDestroyed,
    mightGrowth,
    killGrowth,
    rows,
  };
}

async function getMonsterHuntsSummaryForGuild(
  guildId: string,
  weekStart: string
) {
  const supabase = await createClient();

  const { data: settings } = await supabase
    .from("guild_settings")
    .select("minimum_hunts")
    .eq("guild_id", guildId)
    .single();

  const minimumHunts = settings?.minimum_hunts ?? 0;

  const [{ data: hunts }, { count: memberCount }] = await Promise.all([
    supabase
      .from("monster_hunts")
      .select("member_id, hunt_count, members(player_name)")
      .eq("guild_id", guildId)
      .eq("week_start", weekStart)
      .order("hunt_count", { ascending: false }),
    supabase
      .from("members")
      .select("*", { count: "exact", head: true })
      .eq("guild_id", guildId)
      .eq("active", true),
  ]);

  if (!hunts?.length) return null;

  const rows = hunts.map((row) => ({
    memberId: row.member_id,
    playerName: memberPlayerName(
      row.members as { player_name: string } | { player_name: string }[] | null
    ),
    huntCount: row.hunt_count,
    meetsRequirement: row.hunt_count >= minimumHunts,
  }));

  const totalHunts = rows.reduce((s, r) => s + r.huntCount, 0);
  const failedCount = rows.filter((r) => !r.meetsRequirement).length;
  const activeMembers = memberCount ?? rows.length;

  return {
    weekStart,
    minimumHunts,
    totalHunts,
    averageHunts: rows.length ? Math.round(totalHunts / rows.length) : 0,
    participationRate:
      activeMembers > 0 ? Math.round((rows.length / activeMembers) * 100) : 100,
    failedCount,
    rows,
  };
}
