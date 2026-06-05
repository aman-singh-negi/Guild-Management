import type { ParsedRow } from "../types";
import {
  findColumn,
  getCellString,
  getRowValue,
  parseBooleanValue,
  parseNumericValue,
  type SheetData,
} from "./utils";

const REQUIRED = [
  { key: "playerName", label: "Player Name", aliases: ["player name", "name", "player", "member"] },
];

const OPTIONAL = [
  { key: "kills", label: "Kills", aliases: ["kills", "total kills"] },
  { key: "destroyedMight", label: "Destroyed Might", aliases: ["destroyed might", "destroyed", "dm"] },
  { key: "participated", label: "Participated", aliases: ["participated", "attended", "participation"] },
];

export function parseKvK(sheet: SheetData): {
  rows: ParsedRow[];
  missingColumns: string[];
} {
  const missingColumns: string[] = [];
  const columnMap: Record<string, number> = {};

  for (const col of REQUIRED) {
    const idx = findColumn(sheet.headers, col.aliases);
    if (idx === -1) missingColumns.push(col.label);
    else columnMap[col.key] = idx;
  }

  for (const col of OPTIONAL) {
    const idx = findColumn(sheet.headers, col.aliases);
    if (idx !== -1) columnMap[col.key] = idx;
  }

  if (missingColumns.length > 0) {
    return { rows: [], missingColumns };
  }

  const rows: ParsedRow[] = sheet.rows.map((row, i) => {
    const arr = row as unknown[];
    const errors: string[] = [];
    const playerName = getCellString(getRowValue(arr, columnMap.playerName));

    if (!playerName) errors.push("Missing player name");

    const kills =
      columnMap.kills != null
        ? parseNumericValue(getRowValue(arr, columnMap.kills))
        : 0;
    const destroyedMight =
      columnMap.destroyedMight != null
        ? parseNumericValue(getRowValue(arr, columnMap.destroyedMight))
        : 0;
    const participated =
      columnMap.participated != null
        ? parseBooleanValue(getRowValue(arr, columnMap.participated))
        : true;

    if (columnMap.kills != null && kills == null) errors.push("Invalid kills value");
    if (columnMap.destroyedMight != null && destroyedMight == null) {
      errors.push("Invalid destroyed might value");
    }

    return {
      rowNumber: i + 2,
      playerName,
      values: {
        kills: kills ?? 0,
        destroyed_might: destroyedMight ?? 0,
        participated,
      },
      errors,
      warnings: [],
    };
  });

  return { rows, missingColumns };
}
