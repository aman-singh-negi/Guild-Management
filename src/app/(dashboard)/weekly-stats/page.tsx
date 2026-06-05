import type { Metadata } from "next";
import {
  getAvailableWeeks,
  getWeeklyStatsSummary,
} from "@/features/reports/actions";
import { WeeklyStatsView } from "@/features/weekly-stats/components/weekly-stats-view";

export const metadata: Metadata = {
  title: "Weekly Stats | Guild Commander",
};

interface WeeklyStatsPageProps {
  searchParams: Promise<{ week?: string }>;
}

export default async function WeeklyStatsPage({
  searchParams,
}: WeeklyStatsPageProps) {
  const { week: weekParam } = await searchParams;
  const weeks = await getAvailableWeeks("stats");
  const selectedWeek = weekParam ?? weeks[0] ?? "";
  const summary = selectedWeek
    ? await getWeeklyStatsSummary(selectedWeek)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Weekly Stats</h1>
        <p className="text-muted-foreground">
          Track member might, kills, destroyed might, and week-over-week changes.
        </p>
      </div>
      <WeeklyStatsView
        weeks={weeks}
        initialWeek={selectedWeek}
        summary={summary}
      />
    </div>
  );
}
