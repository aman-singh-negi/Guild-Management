import type { DiscordEmbed, DiscordEmbedField } from "@/lib/discord/types";

export const EMBED_COLOR = 0xf59e0b; // amber-500
export const TOP_N = 10;

export function sanitizeDiscordText(text: string): string {
  return text
    .replace(/@everyone/gi, "@ everyone")
    .replace(/@here/gi, "@ here")
    .replace(/<@&\d+>/g, "")
    .slice(0, 1024);
}

export function guildFooter(tag: string, name: string): { text: string } {
  return { text: `Guild Commander · [${tag}] ${name}` };
}

export function formatWeekDate(weekStart: string): string {
  return new Date(`${weekStart}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function rankingField(
  title: string,
  items: { label: string; value: string }[],
  empty = "No data"
): DiscordEmbedField {
  const value =
    items.length === 0
      ? empty
      : items
          .slice(0, TOP_N)
          .map((item, i) => `${i + 1}. ${sanitizeDiscordText(item.label)} — ${item.value}`)
          .join("\n");

  return {
    name: title,
    value: sanitizeDiscordText(value).slice(0, 1024),
    inline: items.length <= 5,
  };
}

export function baseEmbed(
  title: string,
  description?: string,
  weekStart?: string
): DiscordEmbed {
  return {
    title,
    description: description ? sanitizeDiscordText(description) : undefined,
    color: EMBED_COLOR,
    timestamp: weekStart ? `${weekStart}T12:00:00.000Z` : undefined,
  };
}
