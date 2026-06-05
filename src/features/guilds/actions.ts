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

  // Prefer RPC (atomic, RLS-safe). Falls back to direct insert if migration not run yet.
  const { data: guildId, error: rpcError } = await supabase.rpc(
    "create_guild_for_user",
    {
      p_name: name.trim(),
      p_tag: tag.trim(),
      p_kingdom: kingdom?.trim() || null,
    }
  );

  if (!rpcError && guildId) {
    await setActiveGuild(guildId);
    revalidatePath("/dashboard");
    return { success: true, guildId };
  }

  // Fallback: client-generated UUID avoids SELECT-after-INSERT RLS failure
  const newGuildId = crypto.randomUUID();

  const { error: guildError } = await supabase.from("guilds").insert({
    id: newGuildId,
    name: name.trim(),
    tag: tag.trim().toUpperCase(),
    kingdom: kingdom?.trim() || null,
  });

  if (guildError) {
    if (rpcError?.message?.includes("function") || rpcError?.code === "PGRST202") {
      return {
        error: `${guildError.message}. Run migration 003_fix_guild_creation_rls.sql in Supabase.`,
      };
    }
    return { error: guildError.message };
  }

  const { error: memberError } = await supabase.from("guild_users").insert({
    guild_id: newGuildId,
    user_id: user.id,
    role: "guild_leader",
  });

  if (memberError) {
    return { error: memberError.message };
  }

  await setActiveGuild(newGuildId);
  revalidatePath("/dashboard");

  return { success: true, guildId: newGuildId };
}

export async function joinGuild(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "Not authenticated" };

  const tag = (formData.get("tag") as string)?.trim();
  const inviteCode = (formData.get("invite_code") as string)?.trim();

  if (!tag || !inviteCode) {
    return { error: "Guild tag and invite code are required" };
  }

  const { data: guildId, error } = await supabase.rpc("join_guild_with_invite", {
    p_tag: tag,
    p_invite_code: inviteCode,
  });

  if (error) {
    const message = error.message.includes("Invalid guild tag")
      ? "Invalid guild tag or invite code. Ask your R5 for the correct details."
      : error.message;
    return { error: message };
  }

  if (guildId) {
    await setActiveGuild(guildId);
  }

  revalidatePath("/", "layout");
  return { success: true, guildId };
}

export async function regenerateInviteCode() {
  const guilds = await getUserGuilds();
  const activeId = await getActiveGuildId();
  const active = guilds.find((g) => g.id === activeId) ?? guilds[0];

  if (!active) return { error: "No active guild" };
  if (active.role !== "guild_leader") {
    return { error: "Only guild leaders can regenerate invite codes" };
  }

  const supabase = await createClient();
  const { data: code, error } = await supabase.rpc(
    "regenerate_guild_invite_code",
    { p_guild_id: active.id }
  );

  if (error) return { error: error.message };

  revalidatePath("/settings");
  return { success: true, inviteCode: code as string };
}
