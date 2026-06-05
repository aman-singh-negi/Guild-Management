export interface WeeklyReportData {
  guildName: string;
  guildTag: string;
  weekStart: string;
  totalMight: string;
  mightGrowth: string | null;
  mightGrowthPercent: number | null;
  topHunters: { name: string; hunts: number }[];
  topGrowth: { name: string; growth: string }[];
  failedRequirements: string[];
  minimumHunts: number;
}

export interface MonthlyReportData {
  guildName: string;
  guildTag: string;
  yearMonth: string;
  weeksTracked: number;
  monthlyMightGrowth: string;
  monthlyGrowthPercent: number | null;
  averageWeeklyHunts: number | null;
  bestPerformers: { name: string; growth: string }[];
}

export function generateWeeklyNarrative(data: WeeklyReportData): string {
  const parts: string[] = [];

  if (data.mightGrowthPercent != null) {
    const direction = data.mightGrowthPercent >= 0 ? "increased" : "decreased";
    parts.push(
      `Guild might ${direction} by ${Math.abs(data.mightGrowthPercent).toFixed(1)}% this week (${data.mightGrowth}).`
    );
  } else {
    parts.push(
      `Guild might stands at ${data.totalMight} for the week of ${data.weekStart}.`
    );
  }

  if (data.topGrowth.length > 0) {
    parts.push(
      `${data.topGrowth[0].name} achieved the highest might growth with ${data.topGrowth[0].growth}.`
    );
  }

  if (data.topHunters.length > 0) {
    parts.push(
      `${data.topHunters[0].name} led monster hunts with ${data.topHunters[0].hunts} hunts.`
    );
  } else {
    parts.push("No monster hunt data was uploaded for this week.");
  }

  if (data.minimumHunts > 0) {
    if (data.failedRequirements.length === 0) {
      parts.push("All members met the hunt requirement.");
    } else {
      parts.push(
        `${data.failedRequirements.length} member(s) fell below the ${data.minimumHunts} hunt minimum.`
      );
    }
  }

  return parts.join(" ");
}

export function generateMonthlyNarrative(data: MonthlyReportData): string {
  const monthLabel = new Date(`${data.yearMonth}-01`).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" }
  );

  const parts: string[] = [
    `[${data.guildTag}] ${data.guildName} — ${monthLabel} summary across ${data.weeksTracked} tracked week(s).`,
  ];

  if (data.monthlyGrowthPercent != null) {
    const direction = data.monthlyGrowthPercent >= 0 ? "grew" : "declined";
    parts.push(
      `Total guild might ${direction} by ${Math.abs(data.monthlyGrowthPercent).toFixed(1)}% (${data.monthlyMightGrowth}).`
    );
  }

  if (data.bestPerformers.length > 0) {
    parts.push(
      `${data.bestPerformers[0].name} was the top grower with ${data.bestPerformers[0].growth} combined might growth.`
    );
  }

  if (data.averageWeeklyHunts != null) {
    parts.push(
      `Monster hunt participation averaged ${data.averageWeeklyHunts} hunts per week.`
    );
  }

  return parts.join(" ");
}

export function generateDiscordReport(data: WeeklyReportData): string {
  const lines: string[] = [
    `🏆 Weekly Guild Report — [${data.guildTag}] ${data.guildName}`,
    `📅 Week of ${data.weekStart}`,
    "",
  ];

  if (data.mightGrowth) {
    lines.push(`📈 Guild Growth: ${data.mightGrowth}`);
    lines.push("");
  }

  lines.push("🎯 Top Hunters");
  if (data.topHunters.length === 0) {
    lines.push("No hunt data uploaded");
  } else {
    data.topHunters.forEach((h, i) => {
      lines.push(`${i + 1}. ${h.name} — ${h.hunts}`);
    });
  }

  lines.push("");
  lines.push("📊 Top Growth");
  if (data.topGrowth.length === 0) {
    lines.push("Upload 2+ weeks of stats for growth rankings");
  } else {
    data.topGrowth.forEach((g, i) => {
      lines.push(`${i + 1}. ${g.name} ${g.growth}`);
    });
  }

  if (data.minimumHunts > 0) {
    lines.push("");
    lines.push(`⚠️ Failed Requirements (min ${data.minimumHunts} hunts)`);
    if (data.failedRequirements.length === 0) {
      lines.push("All clear!");
    } else {
      data.failedRequirements.forEach((name) => lines.push(name));
    }
  }

  lines.push("");
  lines.push("— Guild Commander");

  return lines.join("\n");
}
