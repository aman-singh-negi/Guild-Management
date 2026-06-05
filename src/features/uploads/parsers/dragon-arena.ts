import type { ParsedRow } from "../types";
import {
  findColumn,
  getCellString,
  getRowValue,
  parseBooleanValue,
  parseIntegerValue,
  type SheetData,
} from "./utils";

const REQUIRED = [
  { key: "playerName", label: "Player Name", aliases: ["player name", "name", "player", "member"] },
];

const OPTIONAL = [
  { key: "participated", label: "Participated", aliases: ["participated", "attended", "participation"] },
  { key: "wins", label: "Wins", aliases: ["wins", "win"] },
  { key: "losses", label: "Losses", aliases: ["losses", "loss", "lost"] },
];

export function parseDragonArena(sheet: SheetData): {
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

    const participated =
      columnMap.participated != null
        ? parseBooleanValue(getRowValue(arr, columnMap.participated))
        : true;
    const wins =
      columnMap.wins != null
        ? parseIntegerValue(getRowValue(arr, columnMap.wins))
        : 0;
    const losses =
      columnMap.losses != null
        ? parseIntegerValue(getRowValue(arr, columnMap.losses))
        : 0;

    if (wins != null && wins < 0) errors.push("Invalid wins value");
    if (losses != null && losses < 0) errors.push("Invalid losses value");

    return {
      rowNumber: i + 2,
      playerName,
      values: {
        participated,
        wins: wins ?? 0,
        losses: losses ?? 0,
      },
      errors,
      warnings: [],
    };
  });

  return { rows, missingColumns };
}
