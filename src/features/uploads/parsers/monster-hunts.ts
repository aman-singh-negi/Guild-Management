import type { ParsedRow } from "../types";
import {
  findColumn,
  getCellString,
  getRowValue,
  parseIntegerValue,
  type SheetData,
} from "./utils";

const COLUMNS = [
  { key: "playerName", label: "Player Name", aliases: ["player name", "name", "player", "member"] },
  { key: "huntCount", label: "Hunt Count", aliases: ["hunts", "hunt count", "monster hunts", "hunt"] },
];

export function parseMonsterHunts(sheet: SheetData): {
  rows: ParsedRow[];
  missingColumns: string[];
} {
  const missingColumns: string[] = [];
  const columnMap: Record<string, number> = {};

  for (const col of COLUMNS) {
    const idx = findColumn(sheet.headers, col.aliases);
    if (idx === -1) missingColumns.push(col.label);
    else columnMap[col.key] = idx;
  }

  if (missingColumns.length > 0) {
    return { rows: [], missingColumns };
  }

  const rows: ParsedRow[] = sheet.rows.map((row, i) => {
    const arr = row as unknown[];
    const errors: string[] = [];
    const playerName = getCellString(getRowValue(arr, columnMap.playerName));
    const huntCount = parseIntegerValue(getRowValue(arr, columnMap.huntCount));

    if (!playerName) errors.push("Missing player name");
    if (huntCount == null || huntCount < 0) errors.push("Invalid hunt count");

    return {
      rowNumber: i + 2,
      playerName,
      values: { hunt_count: huntCount ?? 0 },
      errors,
      warnings: [],
    };
  });

  return { rows, missingColumns };
}
