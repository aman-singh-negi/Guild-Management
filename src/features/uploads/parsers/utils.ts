import * as XLSX from "xlsx";

export function normalizeHeader(header: string): string {
  return header.toLowerCase().trim().replace(/[_\-]+/g, " ");
}

export function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const idx = normalized.findIndex(
      (h) => h === alias || h.includes(alias)
    );
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseNumericValue(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number") return Math.round(value);

  let str = String(value).trim().toUpperCase().replace(/,/g, "");
  if (!str) return null;

  // Handle formats like "52M", "1.2 B", "500k"
  str = str.replace(/\s+/g, "");

  const match = str.match(/^([\d.]+)\s*([KMBT])?$/);
  if (!match) {
    const plain = Number(str);
    return Number.isFinite(plain) ? Math.round(plain) : null;
  }

  const num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return null;

  const suffix = match[2];
  const multipliers: Record<string, number> = {
    K: 1_000,
    M: 1_000_000,
    B: 1_000_000_000,
    T: 1_000_000_000_000,
  };

  return Math.round(num * (suffix ? multipliers[suffix] : 1));
}

export function parseBooleanValue(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  const str = String(value).trim().toLowerCase();
  return ["yes", "y", "true", "1", "x", "attended", "participated"].includes(
    str
  );
}

export function parseIntegerValue(value: unknown): number | null {
  const num = parseNumericValue(value);
  return num == null ? null : Math.round(num);
}

export function getCellString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

export interface SheetData {
  headers: string[];
  rows: unknown[][];
  headerRowIndex: number;
}

const HEADER_HINTS = [
  "name",
  "player",
  "member",
  "lord",
  "might",
  "power",
  "kill",
  "hunt",
  "points",
];

function scoreHeaderRow(cells: unknown[]): number {
  const text = cells.map((c) => normalizeHeader(getCellString(c))).join(" ");
  return HEADER_HINTS.reduce(
    (score, hint) => score + (text.includes(hint) ? 1 : 0),
    0
  );
}

function detectHeaderRow(raw: unknown[][]): number {
  const limit = Math.min(raw.length, 15);
  let bestRow = 0;
  let bestScore = 0;

  for (let i = 0; i < limit; i++) {
    const score = scoreHeaderRow(raw[i] as unknown[]);
    if (score > bestScore) {
      bestScore = score;
      bestRow = i;
    }
  }

  return bestScore >= 2 ? bestRow : 0;
}

export function readExcelFile(buffer: ArrayBuffer): SheetData {
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    return { headers: [], rows: [], headerRowIndex: 0 };
  }

  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
  });

  if (raw.length === 0) {
    return { headers: [], rows: [], headerRowIndex: 0 };
  }

  const headerRowIndex = detectHeaderRow(raw);
  const headerRow = raw[headerRowIndex] as unknown[];
  const headers = headerRow.map((h) => getCellString(h));

  const rows = raw.slice(headerRowIndex + 1).filter((row) => {
    const arr = row as unknown[];
    return arr.some((cell) => getCellString(cell) !== "");
  });

  return { headers, rows, headerRowIndex };
}

export function getRowValue(row: unknown[], columnIndex: number): unknown {
  if (columnIndex < 0) return "";
  return row[columnIndex] ?? "";
}
