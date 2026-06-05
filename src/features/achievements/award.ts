import type { SupabaseClient } from "@supabase/supabase-js";
import type { UploadType } from "@/features/uploads/types";

const BADGE = {
  MONSTER_SLAYER: "Monster Slayer",
  GROWTH_KING: "Growth King",
  WAR_MACHINE: "War Machine",
  DESTROYER: "Destroyer",
  CONSISTENT_HUNTER: "Consistent Hunter",
  GUILD_FEST_CHAMPION: "Guild Fest Champion",
  DRAGON_VETERAN: "Dragon Arena Veteran",
  KVK_HERO: "KvK Hero",
} as const;

async function awardBadge(
  supabase: SupabaseClient,
  guildId: string,
  memberId: string,
  badgeName: string
) {
  const { data: existing } = await supabase
    .from("badges")
    .select("id")
    .eq("guild_id", guildId)
    .eq("member_id", memberId)
    .eq("badge_name", badgeName)
    .limit(1);

  if (existing?.length) return;

  await supabase.from("badges").insert({
    guild_id: guildId,
    member_id: memberId,
    badge_name: badgeName,
  });
}

async function awardWeeklyTopBadge(
  supabase: SupabaseClient,
  guildId: string,
  memberId: string,
  badgeName: string,
  weekStart: string
) {
  const weeklyBadge = `${badgeName} · ${weekStart}`;
  const { data: existing } = await supabase
    .from("badges")
    .select("id")
    .eq("guild_id", guildId)
    .eq("badge_name", weeklyBadge)
    .limit(1);

  if (existing?.length) return;

  await supabase.from("badges").insert({
    guild_id: guildId,
    member_id: memberId,
    badge_name: weeklyBadge,
  });
}

export async function awardAchievementsAfterUpload(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string,
  uploadType: UploadType
) {
  try {
    if (uploadType === "weekly_stats") {
      await awardStatsBadges(supabase, guildId, weekStart);
    } else if (uploadType === "monster_hunts") {
      await awardHuntBadges(supabase, guildId, weekStart);
    } else if (uploadType === "guild_fest") {
      await awardFestBadges(supabase, guildId, weekStart);
    } else if (uploadType === "dragon_arena") {
      await awardDragonBadges(supabase, guildId);
    } else if (uploadType === "kvk") {
      await awardKvkBadges(supabase, guildId, weekStart);
    }
  } catch (error) {
    console.error("Achievement award failed:", error);
  }
}

async function awardStatsBadges(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
) {
  const { data: prevWeek } = await supabase
    .from("weekly_stats")
    .select("week_start")
    .eq("guild_id", guildId)
    .lt("week_start", weekStart)
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!prevWeek) return;

  const [{ data: current }, { data: previous }] = await Promise.all([
    supabase
      .from("weekly_stats")
      .select("member_id, might, kills, destroyed_might")
      .eq("guild_id", guildId)
      .eq("week_start", weekStart),
    supabase
      .from("weekly_stats")
      .select("member_id, might, kills, destroyed_might")
      .eq("guild_id", guildId)
      .eq("week_start", prevWeek.week_start),
  ]);

  if (!current?.length || !previous?.length) return;

  const prevMap = new Map(previous.map((r) => [r.member_id, r]));
  let topMight = { id: "", growth: -Infinity };
  let topKills = { id: "", growth: -Infinity };
  let topDestroyed = { id: "", growth: -Infinity };

  for (const row of current) {
    const prev = prevMap.get(row.member_id);
    if (!prev) continue;
    const mightG = Number(row.might) - Number(prev.might);
    const killG = Number(row.kills) - Number(prev.kills);
    const destG = Number(row.destroyed_might) - Number(prev.destroyed_might);
    if (mightG > topMight.growth) topMight = { id: row.member_id, growth: mightG };
    if (killG > topKills.growth) topKills = { id: row.member_id, growth: killG };
    if (destG > topDestroyed.growth)
      topDestroyed = { id: row.member_id, growth: destG };
  }

  if (topMight.id && topMight.growth > 0) {
    await awardWeeklyTopBadge(
      supabase,
      guildId,
      topMight.id,
      BADGE.GROWTH_KING,
      weekStart
    );
  }
  if (topKills.id && topKills.growth > 0) {
    await awardWeeklyTopBadge(
      supabase,
      guildId,
      topKills.id,
      BADGE.WAR_MACHINE,
      weekStart
    );
  }
  if (topDestroyed.id && topDestroyed.growth > 0) {
    await awardWeeklyTopBadge(
      supabase,
      guildId,
      topDestroyed.id,
      BADGE.DESTROYER,
      weekStart
    );
  }
}

async function awardHuntBadges(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
) {
  const { data: settings } = await supabase
    .from("guild_settings")
    .select("minimum_hunts")
    .eq("guild_id", guildId)
    .single();

  const minHunts = settings?.minimum_hunts ?? 0;

  const { data: allHunts } = await supabase
    .from("monster_hunts")
    .select("member_id, hunt_count, week_start")
    .eq("guild_id", guildId);

  if (!allHunts?.length) return;

  const totals = new Map<string, number>();
  const byMemberWeek = new Map<string, Set<string>>();

  for (const row of allHunts) {
    totals.set(row.member_id, (totals.get(row.member_id) ?? 0) + row.hunt_count);
    if (minHunts > 0 && row.hunt_count >= minHunts) {
      if (!byMemberWeek.has(row.member_id)) byMemberWeek.set(row.member_id, new Set());
      byMemberWeek.get(row.member_id)!.add(row.week_start);
    }
  }

  for (const [memberId, total] of totals) {
    if (total >= 1000) {
      await awardBadge(supabase, guildId, memberId, BADGE.MONSTER_SLAYER);
    }
  }

  if (minHunts === 0) return;

  const weeks = [...new Set(allHunts.map((h) => h.week_start))].sort();
  for (const [memberId, passedWeeks] of byMemberWeek) {
    let streak = 0;
    let maxStreak = 0;
    for (const week of weeks) {
      if (passedWeeks.has(week)) {
        streak++;
        maxStreak = Math.max(maxStreak, streak);
      } else {
        streak = 0;
      }
    }
    if (maxStreak >= 10) {
      await awardBadge(supabase, guildId, memberId, BADGE.CONSISTENT_HUNTER);
    }
  }

  void weekStart;
}

async function awardFestBadges(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
) {
  const { data } = await supabase
    .from("guild_fest")
    .select("member_id, points")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .order("points", { ascending: false })
    .limit(1);

  if (data?.[0]) {
    await awardWeeklyTopBadge(
      supabase,
      guildId,
      data[0].member_id,
      BADGE.GUILD_FEST_CHAMPION,
      weekStart
    );
  }
}

async function awardDragonBadges(
  supabase: SupabaseClient,
  guildId: string
) {
  const { data } = await supabase
    .from("dragon_arena")
    .select("member_id, participated")
    .eq("guild_id", guildId)
    .eq("participated", true);

  if (!data?.length) return;

  const counts = new Map<string, number>();
  for (const row of data) {
    counts.set(row.member_id, (counts.get(row.member_id) ?? 0) + 1);
  }

  for (const [memberId, count] of counts) {
    if (count >= 20) {
      await awardBadge(supabase, guildId, memberId, BADGE.DRAGON_VETERAN);
    }
  }
}

async function awardKvkBadges(
  supabase: SupabaseClient,
  guildId: string,
  weekStart: string
) {
  const { data } = await supabase
    .from("kvk")
    .select("member_id, kills")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .order("kills", { ascending: false })
    .limit(1);

  if (data?.[0] && Number(data[0].kills) > 0) {
    await awardWeeklyTopBadge(
      supabase,
      guildId,
      data[0].member_id,
      BADGE.KVK_HERO,
      weekStart
    );
  }
}
