"use server";

import { getActiveGuild } from "@/features/guilds/actions";
import { getGuildSettings } from "@/features/settings/actions";
import { memberPlayerName } from "@/lib/analytics/members";
import { growthDiff, growthPercent } from "@/lib/analytics/growth";
import { formatGrowth, formatNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import {
  generateDiscordReport,
  generateMonthlyNarrative,
  generateWeeklyNarrative,
  type MonthlyReportData,
  type WeeklyReportData,
} from "./generator";

export interface WeeklyStatRow {
  memberId: string;
  playerName: string;
  might: number;
  kills: number;
  destroyedMight: number;
  mightGrowth: number | null;
  killGrowth: number | null;
  destroyedGrowth: number | null;
}

export interface MonsterHuntRow {
  memberId: string;
  playerName: string;
  huntCount: number;
  huntGrowth: number | null;
  meetsRequirement: boolean;
}

export interface WeeklyStatsSummary {
  weekStart: string;
  previousWeek: string | null;
  totalMight: number;
  totalKills: number;
  totalDestroyed: number;
  mightGrowth: number | null;
  killGrowth: number | null;
  rows: WeeklyStatRow[];
}

export interface MonsterHuntsSummary {
  weekStart: string;
  previousWeek: string | null;
  minimumHunts: number;
  totalHunts: number;
  huntGrowth: number | null;
  averageHunts: number;
  participationRate: number;
  failedCount: number;
  rows: MonsterHuntRow[];
}

export async function getAvailableWeeks(
  source: "stats" | "hunts" | "all" = "all"
): Promise<string[]> {
  const guild = await getActiveGuild();
  if (!guild) return [];

  const supabase = await createClient();
  const weeks = new Set<string>();

  if (source === "stats" || source === "all") {
    const { data } = await supabase
      .from("weekly_stats")
      .select("week_start")
      .eq("guild_id", guild.id)
      .order("week_start", { ascending: false });
    for (const row of data ?? []) weeks.add(row.week_start);
  }

  if (source === "hunts" || source === "all") {
    const { data } = await supabase
      .from("monster_hunts")
      .select("week_start")
      .eq("guild_id", guild.id)
      .order("week_start", { ascending: false });
    for (const row of data ?? []) weeks.add(row.week_start);
  }

  return [...weeks].sort((a, b) => b.localeCompare(a));
}

export async function getAvailableMonths(): Promise<string[]> {
  const weeks = await getAvailableWeeks("all");
  const months = new Set<string>();
  for (const week of weeks) {
    months.add(week.slice(0, 7));
  }
  return [...months].sort((a, b) => b.localeCompare(a));
}

async function getPreviousWeek(
  guildId: string,
  weekStart: string
): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guildId)
    .lt("week_start", weekStart)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.week_start ?? null;
}

async function getPreviousHuntWeek(
  guildId: string,
  weekStart: string
): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("monster_hunts")
    .select("week_start")
    .eq("guild_id", guildId)
    .lt("week_start", weekStart)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.week_start ?? null;
}

export async function getWeeklyStatsSummary(
  weekStart: string
): Promise<WeeklyStatsSummary | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const supabase = await createClient();
  const previousWeek = await getPreviousWeek(guild.id, weekStart);

  const { data: current } = await supabase
    .from("weekly_stats")
    .select("member_id, might, kills, destroyed_might, members(player_name)")
    .eq("guild_id", guild.id)
    .eq("week_start", weekStart);

  if (!current?.length) return null;

  const prevMap = new Map<string, { might: number; kills: number; destroyed: number }>();
  if (previousWeek) {
    const { data: prev } = await supabase
      .from("weekly_stats")
      .select("member_id, might, kills, destroyed_might")
      .eq("guild_id", guild.id)
      .eq("week_start", previousWeek);
    for (const row of prev ?? []) {
      prevMap.set(row.member_id, {
        might: Number(row.might),
        kills: Number(row.kills),
        destroyed: Number(row.destroyed_might),
      });
    }
  }

  const rows: WeeklyStatRow[] = current.map((row) => {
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

  rows.sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0));

  const totalMight = rows.reduce((s, r) => s + r.might, 0);
  const totalKills = rows.reduce((s, r) => s + r.kills, 0);
  const totalDestroyed = rows.reduce((s, r) => s + r.destroyedMight, 0);

  let mightGrowth: number | null = null;
  let killGrowth: number | null = null;
  if (previousWeek) {
    const prevMight = [...prevMap.values()].reduce((s, r) => s + r.might, 0);
    const prevKills = [...prevMap.values()].reduce((s, r) => s + r.kills, 0);
    mightGrowth = growthDiff(totalMight, prevMight);
    killGrowth = growthDiff(totalKills, prevKills);
  }

  return {
    weekStart,
    previousWeek,
    totalMight,
    totalKills,
    totalDestroyed,
    mightGrowth,
    killGrowth,
    rows,
  };
}

export async function getMonsterHuntsSummary(
  weekStart: string
): Promise<MonsterHuntsSummary | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const settings = await getGuildSettings();
  const minimumHunts = settings?.minimum_hunts ?? 0;

  const supabase = await createClient();
  const previousWeek = await getPreviousHuntWeek(guild.id, weekStart);

  const [{ data: hunts }, { count: memberCount }] = await Promise.all([
    supabase
      .from("monster_hunts")
      .select("member_id, hunt_count, members(player_name)")
      .eq("guild_id", guild.id)
      .eq("week_start", weekStart)
      .order("hunt_count", { ascending: false }),
    supabase
      .from("members")
      .select("*", { count: "exact", head: true })
      .eq("guild_id", guild.id)
      .eq("active", true),
  ]);

  if (!hunts?.length) return null;

  const prevMap = new Map<string, number>();
  if (previousWeek) {
    const { data: prev } = await supabase
      .from("monster_hunts")
      .select("member_id, hunt_count")
      .eq("guild_id", guild.id)
      .eq("week_start", previousWeek);
    for (const row of prev ?? []) {
      prevMap.set(row.member_id, row.hunt_count);
    }
  }

  const rows: MonsterHuntRow[] = hunts.map((row) => {
    const prev = prevMap.get(row.member_id);
    return {
      memberId: row.member_id,
      playerName: memberPlayerName(
        row.members as { player_name: string } | { player_name: string }[] | null
      ),
      huntCount: row.hunt_count,
      huntGrowth: prev != null ? growthDiff(row.hunt_count, prev) : null,
      meetsRequirement: row.hunt_count >= minimumHunts,
    };
  });

  const totalHunts = rows.reduce((s, r) => s + r.huntCount, 0);
  const failedCount = rows.filter((r) => !r.meetsRequirement).length;
  const activeMembers = memberCount ?? rows.length;

  let huntGrowth: number | null = null;
  if (previousWeek) {
    const prevTotal = [...prevMap.values()].reduce((s, count) => s + count, 0);
    huntGrowth = growthDiff(totalHunts, prevTotal);
  }

  return {
    weekStart,
    previousWeek,
    minimumHunts,
    totalHunts,
    huntGrowth,
    averageHunts: rows.length ? Math.round(totalHunts / rows.length) : 0,
    participationRate:
      activeMembers > 0 ? Math.round((rows.length / activeMembers) * 100) : 100,
    failedCount,
    rows,
  };
}

export async function getComplianceFailures(
  weekStart: string
): Promise<{ playerName: string; huntCount: number; required: number }[]> {
  const summary = await getMonsterHuntsSummary(weekStart);
  if (!summary || summary.minimumHunts === 0) return [];

  return summary.rows
    .filter((r) => !r.meetsRequirement)
    .map((r) => ({
      playerName: r.playerName,
      huntCount: r.huntCount,
      required: summary.minimumHunts,
    }));
}

export async function getWeeklyReport(
  weekStart: string
): Promise<(WeeklyReportData & { narrative: string }) | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const [stats, hunts, settings] = await Promise.all([
    getWeeklyStatsSummary(weekStart),
    getMonsterHuntsSummary(weekStart),
    getGuildSettings(),
  ]);

  if (!stats) return null;

  const topGrowth = [...stats.rows]
    .filter((r) => r.mightGrowth != null && r.mightGrowth > 0)
    .sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0))
    .slice(0, 5)
    .map((r) => ({
      name: r.playerName,
      growth: formatGrowth(r.might, r.might - (r.mightGrowth ?? 0)),
    }));

  const topHunters =
    hunts?.rows.slice(0, 5).map((r) => ({
      name: r.playerName,
      hunts: r.huntCount,
    })) ?? [];

  const failedRequirements =
    hunts?.rows
      .filter((r) => !r.meetsRequirement)
      .map((r) => r.playerName) ?? [];

  const mightGrowthPct =
    stats.previousWeek && stats.mightGrowth != null
      ? growthPercent(
          stats.totalMight,
          stats.totalMight - stats.mightGrowth
        )
      : null;

  const data: WeeklyReportData = {
    guildName: guild.name,
    guildTag: guild.tag,
    weekStart,
    totalMight: formatNumber(stats.totalMight),
    mightGrowth: stats.mightGrowth != null ? formatGrowth(stats.totalMight, stats.totalMight - stats.mightGrowth) : null,
    mightGrowthPercent: mightGrowthPct,
    topHunters,
    topGrowth,
    failedRequirements,
    minimumHunts: settings?.minimum_hunts ?? 0,
  };

  return {
    ...data,
    narrative: generateWeeklyNarrative(data),
  };
}

export async function getMonthlyReport(
  yearMonth: string
): Promise<(MonthlyReportData & { narrative: string }) | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const supabase = await createClient();
  const monthStart = `${yearMonth}-01`;
  const monthEnd = new Date(
    parseInt(yearMonth.slice(0, 4), 10),
    parseInt(yearMonth.slice(5, 7), 10),
    0
  )
    .toISOString()
    .split("T")[0];

  const { data: weeksInMonth } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guild.id)
    .gte("week_start", monthStart)
    .lte("week_start", monthEnd)
    .order("week_start", { ascending: true });

  const uniqueWeeks = [...new Set((weeksInMonth ?? []).map((w) => w.week_start))];
  if (!uniqueWeeks.length) return null;

  const firstWeek = uniqueWeeks[0];
  const lastWeek = uniqueWeeks[uniqueWeeks.length - 1];

  const [firstStats, lastStats] = await Promise.all([
    getWeeklyStatsSummary(firstWeek),
    getWeeklyStatsSummary(lastWeek),
  ]);

  if (!firstStats || !lastStats) return null;

  const monthlyMightGrowth = growthDiff(lastStats.totalMight, firstStats.totalMight);
  const monthlyGrowthPct = growthPercent(lastStats.totalMight, firstStats.totalMight);

  // Best performer: highest total might growth across weeks in month
  const memberGrowth = new Map<string, { name: string; growth: number }>();
  for (const week of uniqueWeeks) {
    const summary = await getWeeklyStatsSummary(week);
    if (!summary) continue;
    for (const row of summary.rows) {
      if (row.mightGrowth == null) continue;
      const existing = memberGrowth.get(row.memberId) ?? {
        name: row.playerName,
        growth: 0,
      };
      existing.growth += row.mightGrowth;
      memberGrowth.set(row.memberId, existing);
    }
  }

  const bestPerformers = [...memberGrowth.values()]
    .sort((a, b) => b.growth - a.growth)
    .slice(0, 5)
    .map((p) => ({ name: p.name, growth: formatGrowth(p.growth, 0) }));

  // Hunt participation trend
  let totalHunts = 0;
  let huntWeeks = 0;
  for (const week of uniqueWeeks) {
    const hunts = await getMonsterHuntsSummary(week);
    if (hunts) {
      totalHunts += hunts.totalHunts;
      huntWeeks++;
    }
  }

  const data: MonthlyReportData = {
    guildName: guild.name,
    guildTag: guild.tag,
    yearMonth,
    weeksTracked: uniqueWeeks.length,
    monthlyMightGrowth: formatGrowth(lastStats.totalMight, firstStats.totalMight),
    monthlyGrowthPercent: monthlyGrowthPct,
    averageWeeklyHunts: huntWeeks ? Math.round(totalHunts / huntWeeks) : null,
    bestPerformers,
  };

  return {
    ...data,
    narrative: generateMonthlyNarrative(data),
  };
}

export async function getDiscordExport(weekStart: string): Promise<string | null> {
  const report = await getWeeklyReport(weekStart);
  if (!report) return null;
  return generateDiscordReport(report);
}
