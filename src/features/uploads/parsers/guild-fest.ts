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
  { key: "points", label: "Points", aliases: ["points", "gf points", "guild fest points", "fest points"] },
];

export function parseGuildFest(sheet: SheetData): {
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
    const points = parseIntegerValue(getRowValue(arr, columnMap.points));

    if (!playerName) errors.push("Missing player name");
    if (points == null || points < 0) errors.push("Invalid points value");

    return {
      rowNumber: i + 2,
      playerName,
      values: { points: points ?? 0 },
      errors,
      warnings: [],
    };
  });

  return { rows, missingColumns };
}
