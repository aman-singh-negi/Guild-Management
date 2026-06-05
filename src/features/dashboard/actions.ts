"use server";

import { createClient } from "@/lib/supabase/server";
import { formatNumber, formatGrowth } from "@/lib/format";

function memberPlayerName(
  members: { player_name: string } | { player_name: string }[] | null
): string {
  if (!members) return "Unknown";
  if (Array.isArray(members)) return members[0]?.player_name ?? "Unknown";
  return members.player_name;
}

export interface DashboardStats {
  memberCount: number;
  totalMight: number | null;
  totalKills: number | null;
  weeklyGrowth: string | null;
  weeklyHunts: number | null;
  latestWeek: string | null;
  topHunters: { name: string; hunts: number }[];
}

export async function getDashboardStats(
  guildId: string
): Promise<DashboardStats> {
  const supabase = await createClient();

  const { count: memberCount } = await supabase
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("guild_id", guildId)
    .eq("active", true);

  const { data: latestWeekRow } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guildId)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!latestWeekRow) {
    return {
      memberCount: memberCount ?? 0,
      totalMight: null,
      totalKills: null,
      weeklyGrowth: null,
      weeklyHunts: null,
      latestWeek: null,
      topHunters: [],
    };
  }

  const latestWeek = latestWeekRow.week_start;

  const { data: currentStats } = await supabase
    .from("weekly_stats")
    .select("might, kills, member_id, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", latestWeek);

  const totalMight =
    currentStats?.reduce((sum, row) => sum + Number(row.might), 0) ?? 0;
  const totalKills =
    currentStats?.reduce((sum, row) => sum + Number(row.kills), 0) ?? 0;

  // Previous week for growth
  const { data: prevWeekRow } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guildId)
    .lt("week_start", latestWeek)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  let weeklyGrowth: string | null = null;
  if (prevWeekRow) {
    const { data: prevStats } = await supabase
      .from("weekly_stats")
      .select("might")
      .eq("guild_id", guildId)
      .eq("week_start", prevWeekRow.week_start);

    const prevMight =
      prevStats?.reduce((sum, row) => sum + Number(row.might), 0) ?? 0;
    weeklyGrowth = formatGrowth(totalMight, prevMight);
  }

  const { data: huntRows } = await supabase
    .from("monster_hunts")
    .select("hunt_count, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", latestWeek)
    .order("hunt_count", { ascending: false })
    .limit(5);

  const weeklyHunts =
    huntRows?.reduce((sum, row) => sum + row.hunt_count, 0) ?? null;

  const topHunters =
    huntRows?.map((row) => ({
      name: memberPlayerName(
        row.members as { player_name: string } | { player_name: string }[] | null
      ),
      hunts: row.hunt_count,
    })) ?? [];

  return {
    memberCount: memberCount ?? 0,
    totalMight,
    totalKills,
    weeklyGrowth,
    weeklyHunts,
    latestWeek,
    topHunters,
  };
}

export { formatNumber };
