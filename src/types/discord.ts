export interface DiscordProfile {
  id: string | null;
  username: string | null;
  avatarUrl: string | null;
  displayName: string | null;
}

export interface DiscordAccessConfig {
  discordGuildId: string | null;
  officerRoleId: string | null;
  leaderRoleId: string | null;
  verificationEnabled: boolean;
}

export interface DiscordMembershipResult {
  verified: boolean;
  member: boolean;
  roles: string[];
  message?: string;
}
