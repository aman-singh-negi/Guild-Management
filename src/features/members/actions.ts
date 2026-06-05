"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getActiveGuild } from "@/features/guilds/actions";
import { requireOfficerOrLeader } from "@/lib/permissions";
import { memberSchema, warningSchema } from "./schemas";
import type { Badge, Member, MonsterHunt, WeeklyStat, Warning } from "@/types/database";

export interface MemberWithStats extends Member {
  current_might: number | null;
  current_kills: number | null;
  warning_count: number;
  at_warning_limit: boolean;
}

export async function getMembers(): Promise<MemberWithStats[]> {
  const guild = await getActiveGuild();
  if (!guild) return [];

  const supabase = await createClient();

  const [{ data: members, error }, { data: settings }] = await Promise.all([
    supabase
      .from("members")
      .select("*")
      .eq("guild_id", guild.id)
      .order("player_name"),
    supabase
      .from("guild_settings")
      .select("warning_limit")
      .eq("guild_id", guild.id)
      .single(),
  ]);

  if (error || !members) return [];

  const warningLimit = settings?.warning_limit ?? 3;

  const { data: stats } = await supabase
    .from("weekly_stats")
    .select("member_id, might, kills, week_start")
    .eq("guild_id", guild.id)
    .order("week_start", { ascending: false });

  const latestByMember = new Map<string, { might: number; kills: number }>();
  for (const stat of stats ?? []) {
    if (!latestByMember.has(stat.member_id)) {
      latestByMember.set(stat.member_id, {
        might: stat.might,
        kills: stat.kills,
      });
    }
  }

  const { data: warningCounts } = await supabase
    .from("warnings")
    .select("member_id")
    .eq("guild_id", guild.id);

  const warningsByMember = new Map<string, number>();
  for (const w of warningCounts ?? []) {
    warningsByMember.set(
      w.member_id,
      (warningsByMember.get(w.member_id) ?? 0) + 1
    );
  }

  return members.map((member) => {
    const latest = latestByMember.get(member.id);
    const warningCount = warningsByMember.get(member.id) ?? 0;
    return {
      ...member,
      current_might: latest?.might ?? null,
      current_kills: latest?.kills ?? null,
      warning_count: warningCount,
      at_warning_limit: warningCount >= warningLimit,
    };
  });
}

export async function getMemberById(
  memberId: string
): Promise<{
  member: Member;
  stats: WeeklyStat[];
  hunts: MonsterHunt[];
  warnings: Warning[];
  badges: Badge[];
} | null> {
  const guild = await getActiveGuild();
  if (!guild) return null;

  const supabase = await createClient();

  const { data: member } = await supabase
    .from("members")
    .select("*")
    .eq("id", memberId)
    .eq("guild_id", guild.id)
    .single();

  if (!member) return null;

  const { data: stats } = await supabase
    .from("weekly_stats")
    .select("*")
    .eq("member_id", memberId)
    .eq("guild_id", guild.id)
    .order("week_start", { ascending: false });

  const [{ data: hunts }, { data: warnings }, { data: badges }] =
    await Promise.all([
    supabase
      .from("monster_hunts")
      .select("*")
      .eq("member_id", memberId)
      .eq("guild_id", guild.id)
      .order("week_start", { ascending: false }),
    supabase
      .from("warnings")
      .select("*")
      .eq("member_id", memberId)
      .eq("guild_id", guild.id)
      .order("issued_at", { ascending: false }),
    supabase
      .from("badges")
      .select("*")
      .eq("member_id", memberId)
      .eq("guild_id", guild.id)
      .order("awarded_at", { ascending: false }),
  ]);

  return {
    member,
    stats: stats ?? [],
    hunts: hunts ?? [],
    warnings: warnings ?? [],
    badges: badges ?? [],
  };
}

export async function createMember(formData: FormData) {
  try {
    const { guild } = await requireOfficerOrLeader();
    const supabase = await createClient();

    const parsed = memberSchema.safeParse({
      player_name: formData.get("player_name"),
      rank: formData.get("rank") || null,
      join_date: formData.get("join_date") || null,
      active: formData.get("active") !== "false",
      notes: formData.get("notes") || null,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { error } = await supabase.from("members").insert({
      guild_id: guild.id,
      ...parsed.data,
    });

    if (error) return { error: error.message };

    revalidatePath("/members");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create member" };
  }
}

export async function updateMember(memberId: string, formData: FormData) {
  try {
    const { guild } = await requireOfficerOrLeader();
    const supabase = await createClient();

    const parsed = memberSchema.safeParse({
      player_name: formData.get("player_name"),
      rank: formData.get("rank") || null,
      join_date: formData.get("join_date") || null,
      active: formData.get("active") !== "false",
      notes: formData.get("notes") || null,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { error } = await supabase
      .from("members")
      .update(parsed.data)
      .eq("id", memberId)
      .eq("guild_id", guild.id);

    if (error) return { error: error.message };

    revalidatePath("/members");
    revalidatePath(`/members/${memberId}`);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update member" };
  }
}

export async function deleteMember(memberId: string) {
  try {
    const membership = await requireOfficerOrLeader();
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can delete members" };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("members")
      .delete()
      .eq("id", memberId)
      .eq("guild_id", membership.guild.id);

    if (error) return { error: error.message };

    revalidatePath("/members");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete member" };
  }
}

export async function issueWarning(formData: FormData) {
  try {
    const { guild } = await requireOfficerOrLeader();
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Not authenticated" };

    const parsed = warningSchema.safeParse({
      member_id: formData.get("member_id"),
      reason: formData.get("reason"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const { error } = await supabase.from("warnings").insert({
      guild_id: guild.id,
      member_id: parsed.data.member_id,
      reason: parsed.data.reason,
      issued_by: user.id,
    });

    if (error) return { error: error.message };

    revalidatePath("/members");
    revalidatePath("/dashboard");
    revalidatePath(`/members/${parsed.data.member_id}`);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to issue warning" };
  }
}
