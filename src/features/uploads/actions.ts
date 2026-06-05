"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getActiveGuild } from "@/features/guilds/actions";
import { requireOfficerOrLeader } from "@/lib/permissions";
import { awardAchievementsAfterUpload } from "@/features/achievements/award";
import { postDiscordUploadReport } from "@/features/discord/report-poster";
import { parseExcelBuffer } from "./parsers";
import type { ImportPayload, ImportResult, ParsePreview, UploadType } from "./types";

const TABLE_MAP: Record<UploadType, string> = {
  weekly_stats: "weekly_stats",
  monster_hunts: "monster_hunts",
  guild_fest: "guild_fest",
  dragon_arena: "dragon_arena",
  kvk: "kvk",
};

async function resolveMembers(
  guildId: string,
  playerNames: string[]
): Promise<Map<string, string>> {
  const supabase = await createClient();
  const uniqueNames = [...new Set(playerNames.map((n) => n.trim()))];

  const { data: existing } = await supabase
    .from("members")
    .select("id, player_name")
    .eq("guild_id", guildId)
    .in("player_name", uniqueNames);

  const map = new Map<string, string>();
  for (const m of existing ?? []) {
    map.set(m.player_name.toLowerCase(), m.id);
  }
  return map;
}

async function getExistingRecords(
  guildId: string,
  uploadType: UploadType,
  weekStart: string,
  memberIds: string[]
): Promise<Set<string>> {
  const supabase = await createClient();
  const table = TABLE_MAP[uploadType];

  const { data } = await supabase
    .from(table)
    .select("member_id")
    .eq("guild_id", guildId)
    .eq("week_start", weekStart)
    .in("member_id", memberIds);

  return new Set((data ?? []).map((r) => r.member_id));
}

export async function previewUpload(
  formData: FormData
): Promise<{ preview?: ParsePreview; error?: string }> {
  try {
    const { guild } = await requireOfficerOrLeader();

    const uploadType = formData.get("uploadType") as UploadType;
    const weekStart = formData.get("weekStart") as string;
    const file = formData.get("file") as File;

    if (!uploadType || !weekStart || !file) {
      return { error: "Upload type, week, and file are required" };
    }

    const buffer = await file.arrayBuffer();
    const { rows, missingColumns } = parseExcelBuffer(buffer, uploadType);

    if (missingColumns.length > 0) {
      return {
        preview: {
          uploadType,
          weekStart,
          fileName: file.name,
          rows: [],
          missingColumns,
          globalErrors: [`Missing required columns: ${missingColumns.join(", ")}`],
          validCount: 0,
          errorCount: 0,
          duplicateCount: 0,
          newMemberCount: 0,
        },
      };
    }

    const memberMap = await resolveMembers(
      guild.id,
      rows.map((r) => r.playerName).filter(Boolean)
    );

    const memberIds = rows
      .map((r) => memberMap.get(r.playerName.toLowerCase()))
      .filter((id): id is string => !!id);

    const existingRecords = await getExistingRecords(
      guild.id,
      uploadType,
      weekStart,
      memberIds
    );

    let newMemberCount = 0;
    const enrichedRows = rows.map((row) => {
      const memberId = memberMap.get(row.playerName.toLowerCase());
      const isDuplicate = memberId ? existingRecords.has(memberId) : false;
      const warnings = [...row.warnings];

      if (!memberId) {
        newMemberCount++;
        warnings.push("New member — will be created on import");
      }
      if (isDuplicate) {
        warnings.push("Duplicate — record exists for this week");
      }

      return { ...row, warnings, isDuplicate };
    });

    const errorCount = enrichedRows.filter((r) => r.errors.length > 0).length;
    const duplicateCount = enrichedRows.filter((r) => r.isDuplicate).length;
    const validCount = enrichedRows.filter(
      (r) => r.errors.length === 0 && !r.isDuplicate
    ).length;

    return {
      preview: {
        uploadType,
        weekStart,
        fileName: file.name,
        rows: enrichedRows,
        missingColumns: [],
        globalErrors: [],
        validCount,
        errorCount,
        duplicateCount,
        newMemberCount,
      },
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to parse file" };
  }
}

export async function importUpload(
  payload: ImportPayload
): Promise<ImportResult> {
  try {
    const { guild } = await requireOfficerOrLeader();
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { error: "Not authenticated" };

    const { uploadType, weekStart, fileName, rows } = payload;
    if (!rows.length) return { error: "No rows to import" };

    const memberMap = await resolveMembers(
      guild.id,
      rows.map((r) => r.playerName)
    );

    const membersToCreate = rows
      .filter((r) => !memberMap.has(r.playerName.toLowerCase()))
      .map((r) => r.playerName.trim());

    const uniqueNewMembers = [...new Set(membersToCreate)];

    if (uniqueNewMembers.length > 0) {
      const newMemberRows = uniqueNewMembers.map((name) => ({
        id: crypto.randomUUID(),
        guild_id: guild.id,
        player_name: name,
      }));

      const { error: createError } = await supabase
        .from("members")
        .insert(newMemberRows);

      if (createError) return { error: createError.message };

      for (const m of newMemberRows) {
        memberMap.set(m.player_name.toLowerCase(), m.id);
      }
    }

    const memberIds = rows
      .map((r) => memberMap.get(r.playerName.toLowerCase()))
      .filter((id): id is string => !!id);

    const existingRecords = await getExistingRecords(
      guild.id,
      uploadType,
      weekStart,
      memberIds
    );

    const validRows = rows.filter((row) => {
      const memberId = memberMap.get(row.playerName.toLowerCase());
      return memberId && !existingRecords.has(memberId);
    });

    if (validRows.length === 0) {
      return { error: "No valid rows to import. All records may be duplicates or have errors." };
    }

    const table = TABLE_MAP[uploadType];
    const inserts = validRows.map((row) => {
      const memberId = memberMap.get(row.playerName.toLowerCase())!;
      return {
        guild_id: guild.id,
        member_id: memberId,
        week_start: weekStart,
        ...row.values,
      };
    });

    const { error: insertError } = await supabase.from(table).insert(inserts);

    if (insertError) {
      return { error: `Import failed — no records saved: ${insertError.message}` };
    }

    await supabase.from("uploads").insert({
      guild_id: guild.id,
      file_name: fileName,
      file_type: uploadType,
      uploaded_by: user.id,
    });

    await awardAchievementsAfterUpload(
      supabase,
      guild.id,
      weekStart,
      uploadType
    );

    revalidatePath("/dashboard");
    revalidatePath("/uploads");
    revalidatePath("/members");
    revalidatePath("/weekly-stats");
    revalidatePath("/monster-hunts");
    revalidatePath("/reports");

    let discordPosted = false;
    let discordError: string | undefined;

    if (
      uploadType === "weekly_stats" ||
      uploadType === "monster_hunts" ||
      uploadType === "guild_fest" ||
      uploadType === "dragon_arena" ||
      uploadType === "kvk"
    ) {
      const discordResult = await postDiscordUploadReport(
        guild.id,
        guild.name,
        guild.tag,
        uploadType,
        weekStart
      );
      discordPosted = discordResult.posted;
      if (discordResult.error && !discordResult.skipped) {
        discordError = discordResult.error;
        console.error("Discord report post failed:", discordResult.error);
      }
    }

    return {
      success: true,
      imported: validRows.length,
      membersCreated: uniqueNewMembers.length,
      skipped: rows.length - validRows.length,
      discordPosted,
      discordError,
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Import failed" };
  }
}

export async function getRecentUploads() {
  const guild = await getActiveGuild();
  if (!guild) return [];

  const supabase = await createClient();
  const { data } = await supabase
    .from("uploads")
    .select("id, file_name, file_type, uploaded_at")
    .eq("guild_id", guild.id)
    .order("uploaded_at", { ascending: false })
    .limit(10);

  return data ?? [];
}
