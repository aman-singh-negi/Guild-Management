"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveGuild } from "@/features/guilds/actions";
import { getActiveMembership } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import type { GuildSettings } from "@/types/database";

const settingsSchema = z.object({
  minimum_hunts: z.coerce.number().int().min(0),
  minimum_guild_fest_points: z.coerce.number().int().min(0),
  minimum_dragon_arena_attendance: z.coerce.number().int().min(0),
  warning_limit: z.coerce.number().int().min(1).max(10),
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
