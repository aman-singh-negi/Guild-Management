import type { ParsedRow } from "../types";
import {
  findColumn,
  getCellString,
  getRowValue,
  parseNumericValue,
  type SheetData,
} from "./utils";

const REQUIRED_COLUMNS = [
  {
    key: "playerName",
    label: "Player Name",
    aliases: [
      "player name",
      "name",
      "player",
      "member",
      "lord",
      "lord name",
      "character",
      "commander",
      "igg name",
      "user name",
    ],
  },
  {
    key: "might",
    label: "Might",
    aliases: ["might", "total might", "power", "total power", "lord might"],
  },
  {
    key: "kills",
    label: "Kills",
    aliases: ["kills", "total kills", "kill", "kill count", "t4 kills"],
  },
];

const OPTIONAL_COLUMNS = [
  { key: "destroyedMight", label: "Destroyed Might", aliases: ["destroyed might", "destroyed", "dm"] },
];

export function parseWeeklyStats(sheet: SheetData): {
  rows: ParsedRow[];
  missingColumns: string[];
} {
  const missingColumns: string[] = [];
  const columnMap: Record<string, number> = {};

  for (const col of REQUIRED_COLUMNS) {
    const idx = findColumn(sheet.headers, col.aliases);
    if (idx === -1) missingColumns.push(col.label);
    else columnMap[col.key] = idx;
  }

  for (const col of OPTIONAL_COLUMNS) {
    const idx = findColumn(sheet.headers, col.aliases);
    if (idx !== -1) columnMap[col.key] = idx;
  }

  if (missingColumns.length > 0) {
    return { rows: [], missingColumns };
  }

  const rows: ParsedRow[] = sheet.rows
    .map((row, i) => {
    const arr = row as unknown[];
    const errors: string[] = [];
    const playerName = getCellString(getRowValue(arr, columnMap.playerName));

    if (!playerName) {
      errors.push("Missing player name");
    }

    const might = parseNumericValue(getRowValue(arr, columnMap.might));
    const kills = parseNumericValue(getRowValue(arr, columnMap.kills));
    const destroyedMight = columnMap.destroyedMight != null
      ? parseNumericValue(getRowValue(arr, columnMap.destroyedMight))
      : 0;

    if (might == null) errors.push("Invalid might value");
    if (kills == null) errors.push("Invalid kills value");
    if (columnMap.destroyedMight != null && destroyedMight == null) {
      errors.push("Invalid destroyed might value");
    }

    return {
      rowNumber: i + 2,
      playerName,
      values: {
        might: might ?? 0,
        kills: kills ?? 0,
        destroyed_might: destroyedMight ?? 0,
      },
      errors,
      warnings: [],
    };
  })
    .filter((row) => row.playerName.length > 0);

  return { rows, missingColumns };
}
