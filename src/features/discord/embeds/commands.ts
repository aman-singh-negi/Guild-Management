import { formatGrowth, formatNumber } from "@/lib/format";
import type { DiscordEmbed } from "@/lib/discord/types";
import type {
  MemberProfile,
  MonsterHuntsSummary,
  WeeklyStatsSummary,
} from "@/features/discord/queries";
import {
  baseEmbed,
  formatWeekDate,
  guildFooter,
  rankingField,
  TOP_N,
} from "./components";

export function embedStats(
  tag: string,
  name: string,
  summary: WeeklyStatsSummary
): DiscordEmbed[] {
  const growth =
    summary.mightGrowth != null
      ? formatGrowth(summary.totalMight, summary.totalMight - summary.mightGrowth)
      : "—";

  return [
    {
      ...baseEmbed(`📊 /stats — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [
        { name: "Guild Might", value: formatNumber(summary.totalMight), inline: true },
        { name: "Growth", value: growth, inline: true },
        { name: "Kills", value: formatNumber(summary.totalKills), inline: true },
        rankingField(
          "Top Might",
          [...summary.rows]
            .sort((a, b) => b.might - a.might)
            .slice(0, 5)
            .map((r) => ({ label: r.playerName, value: formatNumber(r.might) }))
        ),
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedHunts(
  tag: string,
  name: string,
  summary: MonsterHuntsSummary
): DiscordEmbed[] {
  return [
    {
      ...baseEmbed(`🎯 /hunts — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [
        { name: "Total Hunts", value: formatNumber(summary.totalHunts), inline: true },
        { name: "Average", value: String(summary.averageHunts), inline: true },
        rankingField(
          "Top Hunters",
          summary.rows
            .slice(0, TOP_N)
            .map((r) => ({ label: r.playerName, value: `${r.huntCount}` }))
        ),
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedLeaderboard(
  tag: string,
  name: string,
  type: string,
  summary: WeeklyStatsSummary | MonsterHuntsSummary
): DiscordEmbed[] {
  let items: { label: string; value: string }[] = [];
  let title = "Leaderboard";

  if (type === "hunts" && "totalHunts" in summary) {
    title = "🎯 Top 10 Hunters";
    items = summary.rows
      .slice(0, TOP_N)
      .map((r) => ({ label: r.playerName, value: `${r.huntCount} hunts` }));
  } else if ("rows" in summary) {
    const stats = summary as WeeklyStatsSummary;
    if (type === "kills") {
      title = "⚔️ Top 10 Kills";
      items = [...stats.rows]
        .sort((a, b) => b.kills - a.kills)
        .slice(0, TOP_N)
        .map((r) => ({ label: r.playerName, value: formatNumber(r.kills) }));
    } else if (type === "growth") {
      title = "📈 Top 10 Growth";
      items = [...stats.rows]
        .filter((r) => r.mightGrowth != null)
        .sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0))
        .slice(0, TOP_N)
        .map((r) => ({
          label: r.playerName,
          value: formatGrowth(r.might, r.might - (r.mightGrowth ?? 0)),
        }));
    } else {
      title = "👑 Top 10 Might";
      items = [...stats.rows]
        .sort((a, b) => b.might - a.might)
        .slice(0, TOP_N)
        .map((r) => ({ label: r.playerName, value: formatNumber(r.might) }));
    }
  }

  return [
    {
      title: `${title} — [${tag}]`,
      color: 0xf59e0b,
      fields: [rankingField("Rankings", items)],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedGrowth(
  tag: string,
  name: string,
  summary: WeeklyStatsSummary
): DiscordEmbed[] {
  const items = [...summary.rows]
    .filter((r) => r.mightGrowth != null && r.mightGrowth > 0)
    .sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0))
    .slice(0, TOP_N)
    .map((r) => ({
      label: r.playerName,
      value: formatGrowth(r.might, r.might - (r.mightGrowth ?? 0)),
    }));

  return [
    {
      ...baseEmbed(`📈 /growth — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [rankingField("Top Growth", items, "Need 2+ weeks of stats")],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedCompliance(
  tag: string,
  name: string,
  weekStart: string,
  failed: { playerName: string; huntCount: number }[],
  minimum: number
): DiscordEmbed[] {
  return [
    {
      ...baseEmbed(`⚠️ /compliance — [${tag}]`, `Week of ${formatWeekDate(weekStart)}`, weekStart),
      description:
        failed.length === 0
          ? "✅ All members met hunt requirements"
          : failed
              .slice(0, TOP_N)
              .map(
                (r) =>
                  `**${r.playerName}** — ${r.huntCount}/${minimum} hunts`
              )
              .join("\n"),
      color: failed.length > 0 ? 0xef4444 : 0x22c55e,
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedMember(tag: string, name: string, member: MemberProfile): DiscordEmbed[] {
  return [
    {
      title: `👤 ${member.playerName}`,
      color: 0xf59e0b,
      fields: [
        { name: "Rank", value: member.rank ?? "—", inline: true },
        { name: "Status", value: member.active ? "Active" : "Inactive", inline: true },
        { name: "Might", value: formatNumber(member.currentMight), inline: true },
        { name: "Kills", value: formatNumber(member.currentKills), inline: true },
        { name: "Latest Hunts", value: member.latestHunts != null ? String(member.latestHunts) : "—", inline: true },
        { name: "Warnings", value: String(member.warningCount), inline: true },
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedMemberList(
  tag: string,
  name: string,
  members: { player_name: string; rank: string | null }[]
): DiscordEmbed[] {
  const list = members
    .slice(0, 25)
    .map((m) => `• ${m.player_name}${m.rank ? ` (${m.rank})` : ""}`)
    .join("\n");

  return [
    {
      title: `📋 Member List — [${tag}]`,
      description: list || "No active members",
      color: 0xf59e0b,
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedGuildStats(
  tag: string,
  name: string,
  memberCount: number,
  latestWeek: string | null,
  stats: WeeklyStatsSummary | null,
  hunts: MonsterHuntsSummary | null
): DiscordEmbed[] {
  const fields = [
    { name: "Active Members", value: String(memberCount), inline: true },
    { name: "Latest Week", value: latestWeek ? formatWeekDate(latestWeek) : "—", inline: true },
  ];

  if (stats) {
    fields.push(
      { name: "Guild Might", value: formatNumber(stats.totalMight), inline: true },
      {
        name: "Weekly Growth",
        value:
          stats.mightGrowth != null
            ? formatGrowth(stats.totalMight, stats.totalMight - stats.mightGrowth)
            : "—",
        inline: true,
      }
    );
  }

  if (hunts) {
    fields.push(
      { name: "Weekly Hunts", value: formatNumber(hunts.totalHunts), inline: true },
      { name: "Below Min", value: String(hunts.failedCount), inline: true }
    );
  }

  return [
    {
      title: `🏰 /guildstats — [${tag}] ${name}`,
      color: 0xf59e0b,
      fields,
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedCompareWeek(
  tag: string,
  name: string,
  weekA: WeeklyStatsSummary | null,
  weekB: WeeklyStatsSummary | null
): DiscordEmbed[] {
  if (!weekA || !weekB) {
    return [
      {
        title: "Compare Week",
        description: "Both weeks need weekly stats data.",
        color: 0xef4444,
      },
    ];
  }

  const mightDelta = weekB.totalMight - weekA.totalMight;
  const killsDelta = weekB.totalKills - weekA.totalKills;

  return [
    {
      title: `📊 /compareweek — [${tag}]`,
      color: 0xf59e0b,
      fields: [
        {
          name: formatWeekDate(weekA.weekStart),
          value: `Might: ${formatNumber(weekA.totalMight)}\nKills: ${formatNumber(weekA.totalKills)}`,
          inline: true,
        },
        {
          name: formatWeekDate(weekB.weekStart),
          value: `Might: ${formatNumber(weekB.totalMight)}\nKills: ${formatNumber(weekB.totalKills)}`,
          inline: true,
        },
        {
          name: "Change",
          value: `Might: ${formatGrowth(weekB.totalMight, weekA.totalMight)}\nKills: ${formatGrowth(weekB.totalKills, weekA.totalKills)}`,
          inline: false,
        },
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedGuildFest(
  tag: string,
  name: string,
  summary: import("@/features/discord/queries").GuildFestSummary
): DiscordEmbed[] {
  const top = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: `${r.points} pts` }));
  return [
    {
      ...baseEmbed(`/guildfest — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [rankingField("Top 10 Points", top)],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedDragonArena(
  tag: string,
  name: string,
  summary: import("@/features/discord/queries").DragonArenaSummary
): DiscordEmbed[] {
  const top = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({
      label: r.playerName,
      value: r.participated ? `${r.wins}W` : "Absent",
    }));
  return [
    {
      ...baseEmbed(`/dragonarena — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [
        { name: "Participants", value: String(summary.participatedCount), inline: true },
        { name: "Total Wins", value: String(summary.totalWins), inline: true },
        rankingField("Performance", top),
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedKvk(
  tag: string,
  name: string,
  summary: import("@/features/discord/queries").KvkSummary
): DiscordEmbed[] {
  const top = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: formatNumber(r.kills) }));
  return [
    {
      ...baseEmbed(`/kvk — [${tag}]`, `Week of ${formatWeekDate(summary.weekStart)}`, summary.weekStart),
      fields: [
        { name: "Participants", value: String(summary.participants), inline: true },
        { name: "Total Kills", value: formatNumber(summary.totalKills), inline: true },
        rankingField("Top KvK", top),
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedRecruitment(
  tag: string,
  name: string,
  applicants: { applicant_name: string; might: number | null; kills: number | null; status: string }[]
): DiscordEmbed[] {
  const pending = applicants.filter((a) => a.status === "pending");
  const list =
    pending.length > 0
      ? pending
          .slice(0, 10)
          .map(
            (a) =>
              `• **${a.applicant_name}** — ${formatNumber(a.might)} might`
          )
          .join("\n")
      : "No pending applicants";

  return [
    {
      title: `📋 /recruitment — [${tag}]`,
      description: list,
      color: 0xf59e0b,
      fields: [
        { name: "Pending", value: String(pending.length), inline: true },
        { name: "Total", value: String(applicants.length), inline: true },
      ],
      footer: guildFooter(tag, name),
    },
  ];
}

export function embedComingSoon(command: string): DiscordEmbed[] {
  return [
    {
      title: `🚧 /${command}`,
      description: "This module is coming in a future Guild Commander update.",
      color: 0x6b7280,
      footer: { text: "Guild Commander" },
    },
  ];
}

export function embedTestReport(tag: string, name: string): DiscordEmbed[] {
  return [
    {
      title: `✅ Guild Commander Connected`,
      description: `Report channel configured for **[${tag}] ${name}**.\n\nAuto-reports will post rich embeds with top 10 leaderboards when stats and hunt files are uploaded.`,
      color: 0x22c55e,
      fields: [
        { name: "Stats Upload", value: "Top 10 Might · Kills · Growth · Summary", inline: false },
        { name: "Hunts Upload", value: "Top 10 Hunters · Compliance · Failed members", inline: false },
        { name: "Slash Commands", value: "/stats /hunts /leaderboard /growth /compliance /member /guildstats", inline: false },
      ],
      footer: guildFooter(tag, name),
    },
  ];
}
