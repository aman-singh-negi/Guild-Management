import { formatGrowth, formatNumber } from "@/lib/format";
import type { MonsterHuntsSummary, WeeklyStatsSummary } from "@/features/reports/actions";

const TOP_N = 10;

export function generateDiscordStatsLeaderboard(
  guildTag: string,
  guildName: string,
  weekStart: string,
  summary: WeeklyStatsSummary
): string {
  const lines: string[] = [
    `📊 **Weekly Stats — [${guildTag}] ${guildName}**`,
    `📅 Week of ${weekStart}`,
    "",
    "👑 **Top 10 Might**",
  ];

  const byMight = [...summary.rows].sort((a, b) => b.might - a.might).slice(0, TOP_N);
  if (byMight.length === 0) {
    lines.push("No data");
  } else {
    byMight.forEach((r, i) => {
      lines.push(`${i + 1}. ${r.playerName} — ${formatNumber(r.might)}`);
    });
  }

  lines.push("");
  lines.push("⚔️ **Top 10 Kills**");
  const byKills = [...summary.rows].sort((a, b) => b.kills - a.kills).slice(0, TOP_N);
  if (byKills.length === 0) {
    lines.push("No data");
  } else {
    byKills.forEach((r, i) => {
      lines.push(`${i + 1}. ${r.playerName} — ${formatNumber(r.kills)}`);
    });
  }

  const withGrowth = summary.rows.filter((r) => r.mightGrowth != null);
  if (withGrowth.length > 0) {
    lines.push("");
    lines.push("📈 **Top 10 Might Growth**");
    const byGrowth = [...withGrowth]
      .sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0))
      .slice(0, TOP_N);
    byGrowth.forEach((r, i) => {
      lines.push(
        `${i + 1}. ${r.playerName} — ${formatGrowth(r.might, r.might - (r.mightGrowth ?? 0))}`
      );
    });
  }

  if (summary.mightGrowth != null) {
    lines.push("");
    lines.push(
      `Guild growth: ${formatGrowth(summary.totalMight, summary.totalMight - summary.mightGrowth)}`
    );
  }

  lines.push("");
  lines.push("— Guild Commander");

  return lines.join("\n");
}

export function generateDiscordHuntsLeaderboard(
  guildTag: string,
  guildName: string,
  weekStart: string,
  summary: MonsterHuntsSummary
): string {
  const lines: string[] = [
    `🎯 **Monster Hunts — [${guildTag}] ${guildName}**`,
    `📅 Week of ${weekStart}`,
    "",
    "🏆 **Top 10 Hunters**",
  ];

  const top = summary.rows.slice(0, TOP_N);
  if (top.length === 0) {
    lines.push("No data");
  } else {
    top.forEach((r, i) => {
      lines.push(`${i + 1}. ${r.playerName} — ${r.huntCount} hunts`);
    });
  }

  lines.push("");
  lines.push(`Total hunts: ${formatNumber(summary.totalHunts)}`);
  if (summary.minimumHunts > 0) {
    lines.push(
      `Below minimum (${summary.minimumHunts}): ${summary.failedCount} member(s)`
    );
  }

  lines.push("");
  lines.push("— Guild Commander");

  return lines.join("\n");
}
