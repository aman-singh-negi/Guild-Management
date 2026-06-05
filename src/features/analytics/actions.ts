"use server";

import { getActiveGuild } from "@/features/guilds/actions";
import { getGuildSettings } from "@/features/settings/actions";
import { createClient } from "@/lib/supabase/server";

export type AnalyticsPeriod = "weekly" | "monthly" | "quarterly" | "yearly";

export interface TrendPoint {
  label: string;
  might: number;
  kills: number;
  destroyedMight: number;
  hunts: number;
  guildFestPoints: number;
  dragonParticipants: number;
  kvkKills: number;
}

export interface ComplianceWeek {
  weekStart: string;
  failedHunts: number;
  failedFest: number;
  failedDragon: number;
  totalMembers: number;
}

export interface AnalyticsData {
  period: AnalyticsPeriod;
  trends: TrendPoint[];
  compliance: ComplianceWeek[];
  latestWeek: string | null;
}

function periodKey(date: string, period: AnalyticsPeriod): string {
  const [y, m] = date.split("-");
  if (period === "weekly") return date;
  if (period === "monthly") return `${y}-${m}`;
  if (period === "quarterly") {
    const q = Math.ceil(parseInt(m, 10) / 3);
    return `${y}-Q${q}`;
  }
  return y;
}

function labelFromKey(key: string, period: AnalyticsPeriod): string {
  if (period === "weekly") {
    return new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }
  return key;
}

export async function getAnalyticsData(
  period: AnalyticsPeriod = "weekly"
): Promise<AnalyticsData | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const supabase = await createClient();
  const settings = await getGuildSettings();

  const minHunts = settings?.minimum_hunts ?? 0;
  const minFest = settings?.minimum_guild_fest_points ?? 0;
  const minDragon = settings?.minimum_dragon_arena_attendance ?? 0;

  const { data: statWeeks } = await supabase
    .from("weekly_stats")
    .select("week_start, might, kills, destroyed_might")
    .eq("guild_id", guild.id)
    .order("week_start", { ascending: true });

  const { data: huntWeeks } = await supabase
    .from("monster_hunts")
    .select("week_start, hunt_count, member_id")
    .eq("guild_id", guild.id);

  const { data: festWeeks } = await supabase
    .from("guild_fest")
    .select("week_start, points, member_id")
    .eq("guild_id", guild.id);

  const { data: dragonWeeks } = await supabase
    .from("dragon_arena")
    .select("week_start, participated, member_id")
    .eq("guild_id", guild.id);

  const { data: kvkWeeks } = await supabase
    .from("kvk")
    .select("week_start, kills, member_id")
    .eq("guild_id", guild.id);

  const allWeeks = new Set<string>();
  for (const r of statWeeks ?? []) allWeeks.add(r.week_start);
  for (const r of huntWeeks ?? []) allWeeks.add(r.week_start);

  const sortedWeeks = [...allWeeks].sort();
  if (sortedWeeks.length === 0) {
    return { period, trends: [], compliance: [], latestWeek: null };
  }

  const bucketMap = new Map<string, TrendPoint>();

  for (const week of sortedWeeks) {
    const key = periodKey(week, period);
    const existing = bucketMap.get(key) ?? {
      label: labelFromKey(key, period),
      might: 0,
      kills: 0,
      destroyedMight: 0,
      hunts: 0,
      guildFestPoints: 0,
      dragonParticipants: 0,
      kvkKills: 0,
    };

    const weekStats = (statWeeks ?? []).filter((s) => s.week_start === week);
    existing.might += weekStats.reduce((s, r) => s + Number(r.might), 0);
    existing.kills += weekStats.reduce((s, r) => s + Number(r.kills), 0);
    existing.destroyedMight += weekStats.reduce(
      (s, r) => s + Number(r.destroyed_might),
      0
    );

    const weekHunts = (huntWeeks ?? []).filter((h) => h.week_start === week);
    existing.hunts += weekHunts.reduce((s, r) => s + r.hunt_count, 0);

    const weekFest = (festWeeks ?? []).filter((f) => f.week_start === week);
    existing.guildFestPoints += weekFest.reduce((s, r) => s + r.points, 0);

    const weekDragon = (dragonWeeks ?? []).filter((d) => d.week_start === week);
    existing.dragonParticipants += weekDragon.filter((d) => d.participated).length;

    const weekKvk = (kvkWeeks ?? []).filter((k) => k.week_start === week);
    existing.kvkKills += weekKvk.reduce((s, r) => s + Number(r.kills), 0);

    bucketMap.set(key, existing);
  }

  const trends = [...bucketMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-16)
    .map(([, v]) => v);

  const compliance: ComplianceWeek[] = [];
  const recentWeeks = sortedWeeks.slice(-12);

  for (const week of recentWeeks) {
    const huntRows = (huntWeeks ?? []).filter((h) => h.week_start === week);
    const festRows = (festWeeks ?? []).filter((f) => f.week_start === week);
    const dragonRows = (dragonWeeks ?? []).filter((d) => d.week_start === week);

    const failedHunts =
      minHunts > 0
        ? huntRows.filter((h) => h.hunt_count < minHunts).length
        : 0;
    const failedFest =
      minFest > 0
        ? festRows.filter((f) => f.points < minFest).length
        : 0;
    const failedDragon =
      minDragon > 0
        ? dragonRows.filter((d) => !d.participated).length
        : 0;

    const memberIds = new Set([
      ...huntRows.map((h) => h.member_id),
      ...festRows.map((f) => f.member_id),
      ...dragonRows.map((d) => d.member_id),
    ]);

    compliance.push({
      weekStart: week,
      failedHunts,
      failedFest,
      failedDragon,
      totalMembers: memberIds.size,
    });
  }

  return {
    period,
    trends,
    compliance,
    latestWeek: sortedWeeks[sortedWeeks.length - 1] ?? null,
  };
}
