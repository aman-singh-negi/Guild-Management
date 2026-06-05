"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { GuildWithRole } from "@/types/database";

const GUILD_COOKIE = "guild_commander_guild_id";

export async function getUserGuilds(): Promise<GuildWithRole[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("guild_users")
    .select(
      `
      role,
      guilds (
        id,
        name,
        tag,
        kingdom,
        description,
        logo_url,
        created_at
      )
    `
    )
    .eq("user_id", user.id);

  if (error || !data) return [];

  return data
    .filter((row) => row.guilds)
    .map((row) => {
      const guild = row.guilds as unknown as GuildWithRole;
      return { ...guild, role: row.role };
    });
}

export async function getActiveGuildId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(GUILD_COOKIE)?.value ?? null;
}

export async function setActiveGuild(guildId: string) {
  const guilds = await getUserGuilds();
  const isMember = guilds.some((g) => g.id === guildId);

  if (!isMember) {
    throw new Error("You are not a member of this guild");
  }

  const cookieStore = await cookies();
  cookieStore.set(GUILD_COOKIE, guildId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });

  revalidatePath("/", "layout");
}

export async function getActiveGuild(): Promise<GuildWithRole | null> {
  const guilds = await getUserGuilds();
  if (guilds.length === 0) return null;

  const activeId = await getActiveGuildId();
  const active = guilds.find((g) => g.id === activeId);

  if (active) return active;

  // Default to first guild
  await setActiveGuild(guilds[0].id);
  return guilds[0];
}

export async function createGuild(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const name = formData.get("name") as string;
  const tag = formData.get("tag") as string;
  const kingdom = (formData.get("kingdom") as string) || null;

  if (!name?.trim() || !tag?.trim()) {
    return { error: "Name and tag are required" };
  }

  const { data: guild, error: guildError } = await supabase
    .from("guilds")
    .insert({ name: name.trim(), tag: tag.trim().toUpperCase(), kingdom })
    .select()
    .single();

  if (guildError) {
    return { error: guildError.message };
  }

  const { error: memberError } = await supabase.from("guild_users").insert({
    guild_id: guild.id,
    user_id: user.id,
    role: "guild_leader",
  });

  if (memberError) {
    return { error: memberError.message };
  }

  await setActiveGuild(guild.id);
  revalidatePath("/dashboard");

  return { success: true, guildId: guild.id };
}
