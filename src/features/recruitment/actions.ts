"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveGuild } from "@/features/guilds/actions";
import { requireOfficerOrLeader } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Recruitment, RecruitmentStatus } from "@/types/database";

const recruitmentSchema = z.object({
  applicant_name: z.string().min(1).max(100),
  might: z.coerce.number().int().min(0).optional().nullable(),
  kills: z.coerce.number().int().min(0).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  status: z.enum(["pending", "accepted", "rejected"]),
});

export async function getRecruitmentList(): Promise<Recruitment[]> {
  const guild = await getActiveGuild();
  if (!guild) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("recruitment")
    .select("*")
    .eq("guild_id", guild.id)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export async function createApplicant(formData: FormData) {
  try {
    const { guild } = await requireOfficerOrLeader();
    const parsed = recruitmentSchema.safeParse({
      applicant_name: formData.get("applicant_name"),
      might: formData.get("might") || null,
      kills: formData.get("kills") || null,
      notes: formData.get("notes") || null,
      status: formData.get("status") || "pending",
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("recruitment").insert({
      guild_id: guild.id,
      ...parsed.data,
    });

    if (error) return { error: error.message };
    revalidatePath("/recruitment");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to add applicant" };
  }
}

export async function updateApplicantStatus(
  id: string,
  status: RecruitmentStatus
) {
  try {
    const { guild } = await requireOfficerOrLeader();
    const supabase = await createClient();
    const { error } = await supabase
      .from("recruitment")
      .update({ status })
      .eq("id", id)
      .eq("guild_id", guild.id);

    if (error) return { error: error.message };
    revalidatePath("/recruitment");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update status" };
  }
}

export async function deleteApplicant(id: string) {
  try {
    const membership = await requireOfficerOrLeader();
    if (membership.role !== "guild_leader") {
      return { error: "Only guild leaders can delete applicants" };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("recruitment")
      .delete()
      .eq("id", id)
      .eq("guild_id", membership.guild.id);

    if (error) return { error: error.message };
    revalidatePath("/recruitment");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete" };
  }
}
