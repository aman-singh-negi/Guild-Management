export type GuildRole = "guild_leader" | "officer" | "member";
export type RecruitmentStatus = "pending" | "accepted" | "rejected";

export interface User {
  id: string;
  email: string | null;
  discord_id: string | null;
  discord_username: string | null;
  discord_avatar_url: string | null;
  discord_display_name: string | null;
  is_platform_admin: boolean;
  created_at: string;
}

export interface Guild {
  id: string;
  name: string;
  tag: string;
  kingdom: string | null;
  description: string | null;
  logo_url: string | null;
  created_at: string;
}

export interface GuildUser {
  id: string;
  guild_id: string;
  user_id: string;
  role: GuildRole;
  created_at: string;
}

export interface GuildWithRole extends Guild {
  role: GuildRole;
}

export interface GuildSettings {
  id: string;
  guild_id: string;
  minimum_hunts: number;
  minimum_guild_fest_points: number;
  minimum_dragon_arena_attendance: number;
  warning_limit: number;
  discord_guild_id: string | null;
  discord_officer_role_id: string | null;
  discord_leader_role_id: string | null;
  discord_verification_enabled: boolean;
  discord_report_channel_id: string | null;
  discord_auto_post_reports: boolean;
  invite_code: string;
  created_at: string;
}

export interface Member {
  id: string;
  guild_id: string;
  player_name: string;
  rank: string | null;
  join_date: string | null;
  active: boolean;
  notes: string | null;
  created_at: string;
}

export interface WeeklyStat {
  id: string;
  guild_id: string;
  member_id: string;
  week_start: string;
  might: number;
  kills: number;
  destroyed_might: number;
  created_at: string;
}

export interface MonsterHunt {
  id: string;
  guild_id: string;
  member_id: string;
  week_start: string;
  hunt_count: number;
  created_at: string;
}

export interface GuildFest {
  id: string;
  guild_id: string;
  member_id: string;
  week_start: string;
  points: number;
  created_at: string;
}

export interface DragonArena {
  id: string;
  guild_id: string;
  member_id: string;
  week_start: string;
  participated: boolean;
  wins: number;
  losses: number;
  created_at: string;
}

export interface KvK {
  id: string;
  guild_id: string;
  member_id: string;
  week_start: string;
  kills: number;
  destroyed_might: number;
  participated: boolean;
  created_at: string;
}

export interface Warning {
  id: string;
  guild_id: string;
  member_id: string;
  reason: string;
  issued_by: string;
  issued_at: string;
}

export interface Badge {
  id: string;
  guild_id: string;
  member_id: string;
  badge_name: string;
  awarded_at: string;
}

export interface Upload {
  id: string;
  guild_id: string;
  file_name: string;
  file_type: string;
  uploaded_by: string;
  uploaded_at: string;
}

export interface Recruitment {
  id: string;
  guild_id: string;
  applicant_name: string;
  might: number | null;
  kills: number | null;
  notes: string | null;
  status: RecruitmentStatus;
  created_at: string;
}
