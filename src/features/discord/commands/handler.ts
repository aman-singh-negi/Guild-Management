import {
  embedCompareWeek,
  embedCompliance,
  embedComingSoon,
  embedDragonArena,
  embedGuildFest,
  embedGrowth,
  embedKvk,
  embedRecruitment,
  embedGuildStats,
  embedHunts,
  embedLeaderboard,
  embedMember,
  embedMemberList,
  embedStats,
} from "@/features/discord/embeds/commands";
import {
  compareWeeksForGuild,
  getAvailableWeeksForGuild,
  getDragonArenaForGuild,
  getGuildFestForGuild,
  getKvkForGuild,
  getEventWeeksForGuild,
  getLatestWeekForSource,
  getRecruitmentForGuild,
  getComplianceForGuild,
  getGuildDashboardForDiscord,
  getLatestWeek,
  getMemberByName,
  getMemberListForGuild,
  getMonsterHuntsForGuild,
  getWeeklyStatsForGuild,
  resolveGuildByDiscordId,
} from "@/features/discord/queries";
import { isOfficerOrLeader, getCallerRoles } from "./auth";
import type {
  DiscordInteraction,
  DiscordInteractionOption,
  DiscordInteractionResponse,
} from "@/lib/discord/types";
import {
  InteractionResponseType,
  InteractionType,
  MessageFlags,
} from "@/lib/discord/types";

function getOption(
  options: DiscordInteractionOption[] | undefined,
  name: string
): string | undefined {
  const opt = options?.find((o) => o.name === name);
  return opt?.value != null ? String(opt.value) : undefined;
}

function reply(
  content: string,
  ephemeral = false
): DiscordInteractionResponse {
  return {
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: {
      content,
      flags: ephemeral ? MessageFlags.EPHEMERAL : undefined,
    },
  };
}

function replyEmbeds(
  embeds: ReturnType<typeof embedStats>,
  ephemeral = false
): DiscordInteractionResponse {
  return {
    type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
    data: {
      embeds,
      flags: ephemeral ? MessageFlags.EPHEMERAL : undefined,
    },
  };
}

function notLinked(): DiscordInteractionResponse {
  return reply(
    "This Discord server is not linked to a Guild Commander workspace. Ask your R5 to configure the server ID in Settings.",
    true
  );
}

function unauthorized(): DiscordInteractionResponse {
  return reply("R4/R5 officers only. You need the configured officer or leader role.", true);
}

function noData(what: string): DiscordInteractionResponse {
  return reply(`No ${what} data found for that week.`, true);
}

async function resolveWeek(
  guildId: string,
  week: string | undefined,
  source: "stats" | "hunts"
): Promise<string | null> {
  if (week) return week;
  return getLatestWeek(guildId, source);
}

export async function handleDiscordInteraction(
  interaction: DiscordInteraction
): Promise<DiscordInteractionResponse> {
  if (interaction.type === InteractionType.PING) {
    return { type: InteractionResponseType.PONG };
  }

  if (interaction.type !== InteractionType.APPLICATION_COMMAND) {
    return reply("Unsupported interaction", true);
  }

  const command = interaction.data?.name;
  const options = interaction.data?.options;
  const discordGuildId = interaction.guild_id;

  if (!discordGuildId || !command) {
    return reply("This command must be used in a linked Discord server.", true);
  }

  const config = await resolveGuildByDiscordId(discordGuildId);
  if (!config) return notLinked();

  const roles = getCallerRoles(interaction);
  if (!isOfficerOrLeader(config, roles)) return unauthorized();

  const { guild_id, guild_tag, guild_name } = config;

  switch (command) {
    case "stats": {
      const week = await resolveWeek(
        guild_id,
        getOption(options, "week"),
        "stats"
      );
      if (!week) return noData("stats");
      const summary = await getWeeklyStatsForGuild(guild_id, week);
      if (!summary) return noData("stats");
      return replyEmbeds(embedStats(guild_tag, guild_name, summary));
    }

    case "hunts": {
      const week = await resolveWeek(
        guild_id,
        getOption(options, "week"),
        "hunts"
      );
      if (!week) return noData("hunt");
      const summary = await getMonsterHuntsForGuild(guild_id, week);
      if (!summary) return noData("hunt");
      return replyEmbeds(embedHunts(guild_tag, guild_name, summary));
    }

    case "leaderboard": {
      const type = getOption(options, "type") ?? "might";
      const weekOpt = getOption(options, "week");

      if (type === "hunts") {
        const week = await resolveWeek(guild_id, weekOpt, "hunts");
        if (!week) return noData("hunt");
        const summary = await getMonsterHuntsForGuild(guild_id, week);
        if (!summary) return noData("hunt");
        return replyEmbeds(
          embedLeaderboard(guild_tag, guild_name, "hunts", summary)
        );
      }

      const week = await resolveWeek(guild_id, weekOpt, "stats");
      if (!week) return noData("stats");
      const summary = await getWeeklyStatsForGuild(guild_id, week);
      if (!summary) return noData("stats");
      return replyEmbeds(
        embedLeaderboard(guild_tag, guild_name, type, summary)
      );
    }

    case "growth":
    case "topgrowth": {
      const week = await resolveWeek(
        guild_id,
        getOption(options, "week"),
        "stats"
      );
      if (!week) return noData("stats");
      const summary = await getWeeklyStatsForGuild(guild_id, week);
      if (!summary) return noData("stats");
      return replyEmbeds(embedGrowth(guild_tag, guild_name, summary));
    }

    case "compliance":
    case "noncompliant": {
      const week = await resolveWeek(
        guild_id,
        getOption(options, "week"),
        "hunts"
      );
      if (!week) return noData("hunt");
      const hunts = await getMonsterHuntsForGuild(guild_id, week);
      if (!hunts) return noData("hunt");
      const failed = await getComplianceForGuild(guild_id, week);
      return replyEmbeds(
        embedCompliance(
          guild_tag,
          guild_name,
          week,
          failed.map((r) => ({
            playerName: r.playerName,
            huntCount: r.huntCount,
          })),
          hunts.minimumHunts
        )
      );
    }

    case "member": {
      const name = getOption(options, "name");
      if (!name) return reply("Player name is required.", true);
      const member = await getMemberByName(guild_id, name);
      if (!member) return reply(`No member found matching "${name}".`, true);
      return replyEmbeds(embedMember(guild_tag, guild_name, member));
    }

    case "memberlist": {
      const members = await getMemberListForGuild(guild_id);
      return replyEmbeds(
        embedMemberList(guild_tag, guild_name, members),
        members.length > 15
      );
    }

    case "guildstats":
    case "weeklysnapshot": {
      const dash = await getGuildDashboardForDiscord(guild_id);
      return replyEmbeds(
        embedGuildStats(
          guild_tag,
          guild_name,
          dash.memberCount,
          dash.latestWeek,
          dash.stats,
          dash.hunts
        )
      );
    }

    case "compareweek": {
      const weekA = getOption(options, "week_a");
      const weekB = getOption(options, "week_b");
      if (!weekA || !weekB) {
        return reply("Both week_a and week_b are required.", true);
      }
      const { weekA: a, weekB: b } = await compareWeeksForGuild(
        guild_id,
        weekA,
        weekB
      );
      return replyEmbeds(embedCompareWeek(guild_tag, guild_name, a, b));
    }

    case "guildfest": {
      const week =
        getOption(options, "week") ??
        (await getLatestWeekForSource(guild_id, "fest"));
      if (!week) return noData("guild fest");
      const summary = await getGuildFestForGuild(guild_id, week);
      if (!summary) return noData("guild fest");
      return replyEmbeds(embedGuildFest(guild_tag, guild_name, summary));
    }

    case "dragonarena": {
      const week =
        getOption(options, "week") ??
        (await getLatestWeekForSource(guild_id, "dragon"));
      if (!week) return noData("dragon arena");
      const summary = await getDragonArenaForGuild(guild_id, week);
      if (!summary) return noData("dragon arena");
      return replyEmbeds(embedDragonArena(guild_tag, guild_name, summary));
    }

    case "kvk": {
      const week =
        getOption(options, "week") ??
        (await getLatestWeekForSource(guild_id, "kvk"));
      if (!week) return noData("kvk");
      const summary = await getKvkForGuild(guild_id, week);
      if (!summary) return noData("kvk");
      return replyEmbeds(embedKvk(guild_tag, guild_name, summary));
    }

    case "recruitment": {
      const applicants = await getRecruitmentForGuild(guild_id);
      return replyEmbeds(
        embedRecruitment(guild_tag, guild_name, applicants),
        true
      );
    }

    case "wartracker":
      return replyEmbeds(embedComingSoon(command));

    default:
      return reply("Unknown command.", true);
  }
}

export async function handleDiscordAutocomplete(
  interaction: DiscordInteraction
): Promise<DiscordInteractionResponse> {
  const command = interaction.data?.name;
  const options = interaction.data?.options;
  const focused = options?.find((o) => o.focused);
  const discordGuildId = interaction.guild_id;

  if (!discordGuildId) {
    return { type: 8, data: { choices: [] } };
  }

  const config = await resolveGuildByDiscordId(discordGuildId);
  if (!config) {
    return { type: 8, data: { choices: [] } };
  }

  let source: "stats" | "hunts" | "fest" | "dragon" | "kvk" = "stats";
  if (command === "hunts" || command === "compliance" || command === "noncompliant") {
    source = "hunts";
  } else if (command === "guildfest") {
    source = "fest";
  } else if (command === "dragonarena") {
    source = "dragon";
  } else if (command === "kvk") {
    source = "kvk";
  }

  const weeks =
    source === "fest" || source === "dragon" || source === "kvk"
      ? await getEventWeeksForGuild(config.guild_id, source)
      : await getAvailableWeeksForGuild(
          config.guild_id,
          source === "hunts" ? "hunts" : "stats"
        );
  const query = (focused?.value as string | undefined)?.toLowerCase() ?? "";

  const choices = weeks
    .filter((w) => w.includes(query))
    .slice(0, 25)
    .map((w) => ({ name: w, value: w }));

  return { type: 8, data: { choices } };
}
