import { registerDiscordSlashCommands } from "@/lib/discord/api";

const COMMAND_DEFINITIONS = [
  {
    name: "stats",
    description: "Weekly guild stats summary and top performers",
    options: [
      {
        name: "week",
        description: "Week start date (YYYY-MM-DD)",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "hunts",
    description: "Monster hunt rankings for the week",
    options: [
      {
        name: "week",
        description: "Week start date (YYYY-MM-DD)",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "leaderboard",
    description: "Top 10 leaderboard by metric",
    options: [
      {
        name: "type",
        description: "Leaderboard type",
        type: 3,
        required: true,
        choices: [
          { name: "Might", value: "might" },
          { name: "Kills", value: "kills" },
          { name: "Growth", value: "growth" },
          { name: "Hunts", value: "hunts" },
        ],
      },
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "growth",
    description: "Top 10 might growth for the week",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "compliance",
    description: "Members below hunt requirements",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "member",
    description: "Look up a guild member profile",
    options: [
      {
        name: "name",
        description: "Player name",
        type: 3,
        required: true,
      },
    ],
  },
  {
    name: "memberlist",
    description: "List active guild members",
  },
  {
    name: "noncompliant",
    description: "Alias for members below hunt requirements",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "topgrowth",
    description: "Alias for top might growth",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "guildstats",
    description: "Guild dashboard overview",
  },
  {
    name: "weeklysnapshot",
    description: "Alias for guild weekly snapshot",
  },
  {
    name: "compareweek",
    description: "Compare two weeks of guild stats",
    options: [
      {
        name: "week_a",
        description: "Earlier week (YYYY-MM-DD)",
        type: 3,
        required: true,
        autocomplete: true,
      },
      {
        name: "week_b",
        description: "Later week (YYYY-MM-DD)",
        type: 3,
        required: true,
        autocomplete: true,
      },
    ],
  },
  {
    name: "dragonarena",
    description: "Dragon Arena participation and wins",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "guildfest",
    description: "Guild Fest points leaderboard",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "kvk",
    description: "KvK performance leaderboard",
    options: [
      {
        name: "week",
        description: "Week start date",
        type: 3,
        required: false,
        autocomplete: true,
      },
    ],
  },
  {
    name: "recruitment",
    description: "View pending recruitment applicants",
  },
  {
    name: "wartracker",
    description: "War tracker (coming soon)",
  },
];

export async function registerGuildCommanderSlashCommands() {
  await registerDiscordSlashCommands(COMMAND_DEFINITIONS);
  return COMMAND_DEFINITIONS.length;
}
