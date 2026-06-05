import type { SupabaseClient } from "@supabase/supabase-js";
import { memberPlayerName } from "@/lib/analytics/members";
import { growthDiff, growthPercent } from "@/lib/analytics/growth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GuildDiscordConfig } from "@/lib/discord/types";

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

export interface MonsterHuntRow {
  memberId: string;
  playerName: string;
  huntCount: number;
  huntGrowth: number | null;
  meetsRequirement: boolean;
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

export interface MemberProfile {
  id: string;
  playerName: string;
  rank: string | null;
  active: boolean;
  currentMight: number | null;
  currentKills: number | null;
  latestHunts: number | null;
  warningCount: number;
}

function db(): SupabaseClient {
  return createAdminClient();
}

export async function resolveGuildByDiscordId(
  discordGuildId: string
): Promise<GuildDiscordConfig | null> {
  const supabase = db();
  const { data } = await supabase
    .from("guild_settings")
    .select(
      `
      guild_id,
      discord_guild_id,
      discord_officer_role_id,
      discord_leader_role_id,
      discord_report_channel_id,
      discord_auto_post_reports,
      minimum_hunts,
      guilds ( name, tag )
    `
    )
    .eq("discord_guild_id", discordGuildId)
    .maybeSingle();

  if (!data?.guild_id) return null;

  const guild = data.guilds as unknown as { name: string; tag: string };

  return {
    guild_id: data.guild_id,
    guild_name: guild.name,
    guild_tag: guild.tag,
    discord_guild_id: data.discord_guild_id!,
    discord_officer_role_id: data.discord_officer_role_id,
    discord_leader_role_id: data.discord_leader_role_id,
    discord_report_channel_id: data.discord_report_channel_id,
    discord_auto_post_reports: data.discord_auto_post_reports,
    minimum_hunts: data.minimum_hunts,
  };
}

export async function getAvailableWeeksForGuild(
  guildId: string,
  source: "stats" | "hunts" | "all" = "all"
): Promise<string[]> {
  const supabase = db();
  const weeks = new Set<string>();

  if (source === "stats" || source === "all") {
    const { data } = await supabase
      .from("weekly_stats")
      .select("week_start")
      .eq("guild_id", guildId)
      .order("week_start", { ascending: false });
    for (const row of data ?? []) weeks.add(row.week_start);
  }

  if (source === "hunts" || source === "all") {
    const { data } = await supabase
      .from("monster_hunts")
      .select("week_start")
      .eq("guild_id", guildId)
      .order("week_start", { ascending: false });
    for (const row of data ?? []) weeks.add(row.week_start);
  }

  return [...weeks].sort((a, b) => b.localeCompare(a));
}

export async function getLatestWeek(
  guildId: string,
  source: "stats" | "hunts"
): Promise<string | null> {
  const weeks = await getAvailableWeeksForGuild(guildId, source);
  return weeks[0] ?? null;
}

async function getPreviousStatsWeek(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
): Promise<string | null> {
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
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
): Promise<string | null> {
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

export async function getWeeklyStatsForGuild(
  guildId: string,
  weekStart: string
): Promise<WeeklyStatsSummary | null> {
  const supabase = db();
  const previousWeek = await getPreviousStatsWeek(supabase, guildId, weekStart);

  const { data: current } = await supabase
    .from("weekly_stats")
    .select("member_id, might, kills, destroyed_might, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart);

  if (!current?.length) return null;

  const prevMap = new Map<
    string,
    { might: number; kills: number; destroyed: number }
  >();
  if (previousWeek) {
    const { data: prev } = await supabase
      .from("weekly_stats")
      .select("member_id, might, kills, destroyed_might")
      .eq("guild_id", guildId)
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

export async function getMonsterHuntsForGuild(
  guildId: string,
  weekStart: string,
  minimumHunts?: number
): Promise<MonsterHuntsSummary | null> {
  const supabase = db();
  const previousWeek = await getPreviousHuntWeek(supabase, guildId, weekStart);

  let minHunts = minimumHunts;
  if (minHunts === undefined) {
    const { data: settings } = await supabase
      .from("guild_settings")
      .select("minimum_hunts")
      .eq("guild_id", guildId)
      .single();
    minHunts = settings?.minimum_hunts ?? 0;
  }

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

  const prevMap = new Map<string, number>();
  if (previousWeek) {
    const { data: prev } = await supabase
      .from("monster_hunts")
      .select("member_id, hunt_count")
      .eq("guild_id", guildId)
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
      meetsRequirement: row.hunt_count >= minHunts!,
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
    minimumHunts: minHunts!,
    totalHunts,
    huntGrowth,
    averageHunts: rows.length ? Math.round(totalHunts / rows.length) : 0,
    participationRate:
      activeMembers > 0 ? Math.round((rows.length / activeMembers) * 100) : 100,
    failedCount,
    rows,
  };
}

export async function getComplianceForGuild(
  guildId: string,
  weekStart: string
): Promise<MonsterHuntRow[]> {
  const summary = await getMonsterHuntsForGuild(guildId, weekStart);
  if (!summary || summary.minimumHunts === 0) return [];
  return summary.rows.filter((r) => !r.meetsRequirement);
}

export async function getMemberByName(
  guildId: string,
  name: string
): Promise<MemberProfile | null> {
  const supabase = db();
  const { data: member } = await supabase
    .from("members")
    .select("id, player_name, rank, active")
    .eq("guild_id", guildId)
    .ilike("player_name", name.trim())
    .limit(1)
    .maybeSingle();

  if (!member) return null;

  const [{ data: stats }, { data: hunts }, { count: warnings }] =
    await Promise.all([
      supabase
        .from("weekly_stats")
        .select("might, kills")
        .eq("member_id", member.id)
        .order("week_start", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("monster_hunts")
        .select("hunt_count")
        .eq("member_id", member.id)
        .order("week_start", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("warnings")
        .select("*", { count: "exact", head: true })
        .eq("member_id", member.id),
    ]);

  return {
    id: member.id,
    playerName: member.player_name,
    rank: member.rank,
    active: member.active,
    currentMight: stats?.might ?? null,
    currentKills: stats?.kills ?? null,
    latestHunts: hunts?.hunt_count ?? null,
    warningCount: warnings ?? 0,
  };
}

export async function getMemberListForGuild(guildId: string) {
  const supabase = db();
  const { data: members } = await supabase
    .from("members")
    .select("id, player_name, rank, active")
    .eq("guild_id", guildId)
    .eq("active", true)
    .order("player_name");

  return members ?? [];
}

export async function getGuildDashboardForDiscord(guildId: string) {
  const supabase = db();

  const { count: memberCount } = await supabase
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("guild_id", guildId)
    .eq("active", true);

  const latestWeek = await getLatestWeek(guildId, "stats");
  if (!latestWeek) {
    return { memberCount: memberCount ?? 0, latestWeek: null, stats: null, hunts: null };
  }

  const [stats, hunts] = await Promise.all([
    getWeeklyStatsForGuild(guildId, latestWeek),
    getMonsterHuntsForGuild(guildId, latestWeek),
  ]);

  return { memberCount: memberCount ?? 0, latestWeek, stats, hunts };
}

export async function compareWeeksForGuild(
  guildId: string,
  weekA: string,
  weekB: string
) {
  const [a, b] = await Promise.all([
    getWeeklyStatsForGuild(guildId, weekA),
    getWeeklyStatsForGuild(guildId, weekB),
  ]);
  return { weekA: a, weekB: b };
}

export interface EventRow {
  memberId: string;
  playerName: string;
  value: number;
  participated?: boolean;
}

export interface GuildFestSummary {
  weekStart: string;
  minimumPoints: number;
  totalPoints: number;
  failedCount: number;
  rows: { memberId: string; playerName: string; points: number; meetsRequirement: boolean }[];
}

export async function getGuildFestForGuild(
  guildId: string,
  weekStart: string
): Promise<GuildFestSummary | null> {
  const supabase = db();
  const { data: settings } = await supabase
    .from("guild_settings")
    .select("minimum_guild_fest_points")
    .eq("guild_id", guildId)
    .single();

  const minimumPoints = settings?.minimum_guild_fest_points ?? 0;

  const { data } = await supabase
    .from("guild_fest")
    .select("member_id, points, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .order("points", { ascending: false });

  if (!data?.length) return null;

  const rows = data.map((row) => ({
    memberId: row.member_id,
    playerName: memberPlayerName(
      row.members as { player_name: string } | { player_name: string }[] | null
    ),
    points: row.points,
    meetsRequirement: row.points >= minimumPoints,
  }));

  return {
    weekStart,
    minimumPoints,
    totalPoints: rows.reduce((s, r) => s + r.points, 0),
    failedCount: rows.filter((r) => !r.meetsRequirement).length,
    rows,
  };
}

export interface DragonArenaSummary {
  weekStart: string;
  participatedCount: number;
  totalWins: number;
  rows: { memberId: string; playerName: string; participated: boolean; wins: number; losses: number }[];
}

export async function getDragonArenaForGuild(
  guildId: string,
  weekStart: string
): Promise<DragonArenaSummary | null> {
  const supabase = db();
  const { data } = await supabase
    .from("dragon_arena")
    .select("member_id, participated, wins, losses, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .order("wins", { ascending: false });

  if (!data?.length) return null;

  const rows = data.map((row) => ({
    memberId: row.member_id,
    playerName: memberPlayerName(
      row.members as { player_name: string } | { player_name: string }[] | null
    ),
    participated: row.participated,
    wins: row.wins,
    losses: row.losses,
  }));

  return {
    weekStart,
    participatedCount: rows.filter((r) => r.participated).length,
    totalWins: rows.reduce((s, r) => s + r.wins, 0),
    rows,
  };
}

export interface KvkSummary {
  weekStart: string;
  totalKills: number;
  totalDestroyed: number;
  participants: number;
  rows: { memberId: string; playerName: string; kills: number; destroyedMight: number; participated: boolean }[];
}

export async function getKvkForGuild(
  guildId: string,
  weekStart: string
): Promise<KvkSummary | null> {
  const supabase = db();
  const { data } = await supabase
    .from("kvk")
    .select("member_id, kills, destroyed_might, participated, members(player_name)")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .order("kills", { ascending: false });

  if (!data?.length) return null;

  const rows = data.map((row) => ({
    memberId: row.member_id,
    playerName: memberPlayerName(
      row.members as { player_name: string } | { player_name: string }[] | null
    ),
    kills: Number(row.kills),
    destroyedMight: Number(row.destroyed_might),
    participated: row.participated,
  }));

  return {
    weekStart,
    totalKills: rows.reduce((s, r) => s + r.kills, 0),
    totalDestroyed: rows.reduce((s, r) => s + r.destroyedMight, 0),
    participants: rows.filter((r) => r.participated).length,
    rows,
  };
}

export async function getRecruitmentForGuild(guildId: string) {
  const supabase = db();
  const { data } = await supabase
    .from("recruitment")
    .select("*")
    .eq("guild_id", guildId)
    .order("created_at", { ascending: false })
    .limit(15);

  return data ?? [];
}

export async function getLatestWeekForSource(
  guildId: string,
  source: "fest" | "dragon" | "kvk"
): Promise<string | null> {
  const weeks = await getEventWeeksForGuild(guildId, source);
  return weeks[0] ?? null;
}

export async function getEventWeeksForGuild(
  guildId: string,
  source: "fest" | "dragon" | "kvk"
): Promise<string[]> {
  const supabase = db();
  const table =
    source === "fest"
      ? "guild_fest"
      : source === "dragon"
        ? "dragon_arena"
        : "kvk";

  const { data } = await supabase
    .from(table)
    .select("week_start")
    .eq("guild_id", guildId)
    .order("week_start", { ascending: false });

  return [...new Set((data ?? []).map((r) => r.week_start))];
}

export { growthPercent };
