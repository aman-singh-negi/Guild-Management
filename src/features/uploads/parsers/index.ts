import type { ParsedRow, UploadType } from "../types";
import { parseDragonArena } from "./dragon-arena";
import { parseGuildFest } from "./guild-fest";
import { parseKvK } from "./kvk";
import { parseMonsterHunts } from "./monster-hunts";
import { parseWeeklyStats } from "./weekly-stats";
import { readExcelFile, type SheetData } from "./utils";

export function parseExcelBuffer(
  buffer: ArrayBuffer,
  uploadType: UploadType
): { rows: ParsedRow[]; missingColumns: string[]; sheet: SheetData } {
  const sheet = readExcelFile(buffer);

  if (sheet.headers.length === 0) {
    return {
      rows: [],
      missingColumns: ["No data found in spreadsheet"],
      sheet,
    };
  }

  const parsers = {
    weekly_stats: parseWeeklyStats,
    monster_hunts: parseMonsterHunts,
    guild_fest: parseGuildFest,
    dragon_arena: parseDragonArena,
    kvk: parseKvK,
  };

  const result = parsers[uploadType](sheet);
  return { ...result, sheet };
}

export { readExcelFile };
