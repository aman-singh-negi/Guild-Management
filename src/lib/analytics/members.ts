export function memberPlayerName(
  members: { player_name: string } | { player_name: string }[] | null
): string {
  if (!members) return "Unknown";
  if (Array.isArray(members)) return members[0]?.player_name ?? "Unknown";
  return members.player_name;
}
