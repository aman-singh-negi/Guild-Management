import { formatGrowth, formatNumber } from "@/lib/format";
import type { DiscordEmbed } from "@/lib/discord/types";
import type {
  DragonArenaSummary,
  GuildFestSummary,
  KvkSummary,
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

export function buildStatsUploadEmbeds(
  guildTag: string,
  guildName: string,
  summary: WeeklyStatsSummary,
  huntCompliance?: MonsterHuntsSummary | null
): DiscordEmbed[] {
  const growthText =
    summary.mightGrowth != null
      ? formatGrowth(summary.totalMight, summary.totalMight - summary.mightGrowth)
      : "Upload 2+ weeks for growth";

  const summaryEmbed: DiscordEmbed = {
    ...baseEmbed(
      `📊 Weekly Stats — [${guildTag}] ${guildName}`,
      `Week of ${formatWeekDate(summary.weekStart)}`,
      summary.weekStart
    ),
    fields: [
      {
        name: "Guild Might",
        value: formatNumber(summary.totalMight),
        inline: true,
      },
      {
        name: "Weekly Growth",
        value: growthText,
        inline: true,
      },
      {
        name: "Total Kills",
        value: formatNumber(summary.totalKills),
        inline: true,
      },
      {
        name: "Members Tracked",
        value: String(summary.rows.length),
        inline: true,
      },
    ],
    footer: guildFooter(guildTag, guildName),
  };

  const byMight = [...summary.rows]
    .sort((a, b) => b.might - a.might)
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: formatNumber(r.might) }));

  const byKills = [...summary.rows]
    .sort((a, b) => b.kills - a.kills)
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: formatNumber(r.kills) }));

  const mightEmbed: DiscordEmbed = {
    title: "👑 Top 10 Might",
    color: 0xf59e0b,
    fields: [rankingField("Rankings", byMight)],
    footer: guildFooter(guildTag, guildName),
  };

  const killsEmbed: DiscordEmbed = {
    title: "⚔️ Top 10 Kills",
    color: 0xf59e0b,
    fields: [rankingField("Rankings", byKills)],
    footer: guildFooter(guildTag, guildName),
  };

  const embeds: DiscordEmbed[] = [summaryEmbed, mightEmbed, killsEmbed];

  const withGrowth = summary.rows.filter((r) => r.mightGrowth != null);
  if (withGrowth.length > 0) {
    const byGrowth = [...withGrowth]
      .sort((a, b) => (b.mightGrowth ?? 0) - (a.mightGrowth ?? 0))
      .slice(0, TOP_N)
      .map((r) => ({
        label: r.playerName,
        value: formatGrowth(r.might, r.might - (r.mightGrowth ?? 0)),
      }));

    embeds.push({
      title: "📈 Top 10 Might Growth",
      color: 0xf59e0b,
      fields: [rankingField("Rankings", byGrowth)],
      footer: guildFooter(guildTag, guildName),
    });
  }

  if (huntCompliance && huntCompliance.minimumHunts > 0) {
    const failed = huntCompliance.rows.filter((r) => !r.meetsRequirement);
    if (failed.length > 0) {
      embeds.push({
        title: "⚠️ Below Hunt Requirements",
        color: 0xef4444,
        description: failed
          .slice(0, TOP_N)
          .map(
            (r) =>
              `**${r.playerName}** — ${r.huntCount}/${huntCompliance.minimumHunts} hunts`
          )
          .join("\n"),
        footer: guildFooter(guildTag, guildName),
      });
    }
  }

  return embeds.slice(0, 10);
}

export function buildHuntsUploadEmbeds(
  guildTag: string,
  guildName: string,
  summary: MonsterHuntsSummary
): DiscordEmbed[] {
  const hunters = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: `${r.huntCount} hunts` }));

  const huntersEmbed: DiscordEmbed = {
    ...baseEmbed(
      `🎯 Monster Hunts — [${guildTag}] ${guildName}`,
      `Week of ${formatWeekDate(summary.weekStart)}`,
      summary.weekStart
    ),
    fields: [rankingField("🏆 Top 10 Hunters", hunters)],
    footer: guildFooter(guildTag, guildName),
  };

  const complianceEmbed: DiscordEmbed = {
    title: "📋 Hunt Compliance",
    color: 0xf59e0b,
    fields: [
      { name: "Total Hunts", value: formatNumber(summary.totalHunts), inline: true },
      { name: "Average", value: String(summary.averageHunts), inline: true },
      { name: "Participation", value: `${summary.participationRate}%`, inline: true },
      {
        name: "Minimum Required",
        value: String(summary.minimumHunts),
        inline: true,
      },
      {
        name: "Below Requirement",
        value: String(summary.failedCount),
        inline: true,
      },
    ],
    footer: guildFooter(guildTag, guildName),
  };

  const embeds: DiscordEmbed[] = [huntersEmbed, complianceEmbed];

  const failed = summary.rows.filter((r) => !r.meetsRequirement);
  if (failed.length > 0 && summary.minimumHunts > 0) {
    embeds.push({
      title: "⚠️ Members Below Requirements",
      color: 0xef4444,
      description: failed
        .slice(0, TOP_N)
        .map(
          (r) =>
            `**${r.playerName}** — ${r.huntCount}/${summary.minimumHunts} hunts`
        )
        .join("\n"),
      footer: guildFooter(guildTag, guildName),
    });
  }

  return embeds;
}

export function statsUploadPing(
  officerRoleId: string | null,
  failedHuntCount?: number
): string {
  const mention = officerRoleId ? `<@&${officerRoleId}>` : "";
  if (failedHuntCount && failedHuntCount > 0) {
    return `${mention} Weekly stats report uploaded · ${failedHuntCount} member(s) below hunt requirements`.trim();
  }
  return `${mention} Weekly stats report uploaded`.trim();
}

export function huntsUploadPing(
  officerRoleId: string | null,
  failedCount: number
): string {
  const mention = officerRoleId ? `<@&${officerRoleId}>` : "";
  if (failedCount > 0) {
    return `${mention} ${failedCount} member(s) below hunt requirements`.trim();
  }
  return `${mention} Weekly hunt report uploaded`.trim();
}

export function eventUploadPing(
  officerRoleId: string | null,
  event: string
): string {
  const mention = officerRoleId ? `<@&${officerRoleId}>` : "";
  return `${mention} ${event} report uploaded`.trim();
}

export function buildGuildFestUploadEmbeds(
  guildTag: string,
  guildName: string,
  summary: GuildFestSummary
): DiscordEmbed[] {
  const top = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: `${r.points} pts` }));

  return [
    {
      ...baseEmbed(
        `🎪 Guild Fest — [${guildTag}] ${guildName}`,
        `Week of ${formatWeekDate(summary.weekStart)}`,
        summary.weekStart
      ),
      fields: [
        rankingField("🏆 Top 10 Points", top),
        {
          name: "Below Minimum",
          value: String(summary.failedCount),
          inline: true,
        },
        {
          name: "Min Required",
          value: String(summary.minimumPoints),
          inline: true,
        },
      ],
      footer: guildFooter(guildTag, guildName),
    },
  ];
}

export function buildDragonArenaUploadEmbeds(
  guildTag: string,
  guildName: string,
  summary: DragonArenaSummary
): DiscordEmbed[] {
  const top = summary.rows
    .filter((r) => r.wins > 0)
    .slice(0, TOP_N)
    .map((r) => ({ label: r.playerName, value: `${r.wins}W / ${r.losses}L` }));

  return [
    {
      ...baseEmbed(
        `🐉 Dragon Arena — [${guildTag}] ${guildName}`,
        `Week of ${formatWeekDate(summary.weekStart)}`,
        summary.weekStart
      ),
      fields: [
        {
          name: "Participants",
          value: String(summary.participatedCount),
          inline: true,
        },
        { name: "Total Wins", value: String(summary.totalWins), inline: true },
        rankingField("Top Performers", top, "No wins recorded"),
      ],
      footer: guildFooter(guildTag, guildName),
    },
  ];
}

export function buildKvkUploadEmbeds(
  guildTag: string,
  guildName: string,
  summary: KvkSummary
): DiscordEmbed[] {
  const top = summary.rows
    .slice(0, TOP_N)
    .map((r) => ({
      label: r.playerName,
      value: `${formatNumber(r.kills)} kills`,
    }));

  return [
    {
      ...baseEmbed(
        `⚔️ KvK — [${guildTag}] ${guildName}`,
        `Week of ${formatWeekDate(summary.weekStart)}`,
        summary.weekStart
      ),
      fields: [
        {
          name: "Participants",
          value: String(summary.participants),
          inline: true,
        },
        {
          name: "Total Kills",
          value: formatNumber(summary.totalKills),
          inline: true,
        },
        rankingField("🏆 Top 10 KvK", top),
      ],
      footer: guildFooter(guildTag, guildName),
    },
  ];
}
