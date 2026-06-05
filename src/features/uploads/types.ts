export type UploadType =
  | "weekly_stats"
  | "monster_hunts"
  | "guild_fest"
  | "dragon_arena"
  | "kvk";

export const UPLOAD_TYPE_LABELS: Record<UploadType, string> = {
  weekly_stats: "Weekly Stats",
  monster_hunts: "Monster Hunts",
  guild_fest: "Guild Fest",
  dragon_arena: "Dragon Arena",
  kvk: "KvK",
};

export const UPLOAD_TYPE_DESCRIPTIONS: Record<UploadType, string> = {
  weekly_stats: "Might, kills, and destroyed might per member",
  monster_hunts: "Monster hunt counts per member",
  guild_fest: "Guild Fest points per member",
  dragon_arena: "Dragon Arena participation, wins, and losses",
  kvk: "KvK kills, destroyed might, and participation",
};

export interface ParsedRow {
  rowNumber: number;
  playerName: string;
  values: Record<string, string | number | boolean>;
  errors: string[];
  warnings: string[];
  isDuplicate?: boolean;
}

export interface ParsePreview {
  uploadType: UploadType;
  weekStart: string;
  fileName: string;
  rows: ParsedRow[];
  missingColumns: string[];
  globalErrors: string[];
  validCount: number;
  errorCount: number;
  duplicateCount: number;
  newMemberCount: number;
}

export interface ImportPayload {
  uploadType: UploadType;
  weekStart: string;
  fileName: string;
  rows: Array<{
    playerName: string;
    values: Record<string, string | number | boolean>;
  }>;
}

export interface ImportResult {
  success?: boolean;
  error?: string;
  imported?: number;
  membersCreated?: number;
  skipped?: number;
  discordPosted?: boolean;
  discordError?: string;
}
