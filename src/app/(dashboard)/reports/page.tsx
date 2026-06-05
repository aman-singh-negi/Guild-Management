import type { Metadata } from "next";
import {
  getAvailableMonths,
  getAvailableWeeks,
  getDiscordExport,
  getMonthlyReport,
  getWeeklyReport,
} from "@/features/reports/actions";
import { ReportsView } from "@/features/reports/components/reports-view";

export const metadata: Metadata = {
  title: "Reports | Guild Commander",
};

interface ReportsPageProps {
  searchParams: Promise<{ week?: string; month?: string }>;
}

export default async function ReportsPage({
  searchParams,
}: ReportsPageProps) {
  const { week: weekParam, month: monthParam } = await searchParams;

  const [weeks, months] = await Promise.all([
    getAvailableWeeks("all"),
    getAvailableMonths(),
  ]);

  const selectedWeek = weekParam ?? weeks[0] ?? "";
  const selectedMonth = monthParam ?? months[0] ?? "";

  const [weeklyReport, monthlyReport, discordExport] = await Promise.all([
    selectedWeek ? getWeeklyReport(selectedWeek) : null,
    selectedMonth ? getMonthlyReport(selectedMonth) : null,
    selectedWeek ? getDiscordExport(selectedWeek) : null,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Generate weekly, monthly, and Discord-ready guild reports.
        </p>
      </div>
      <ReportsView
        weeks={weeks}
        months={months}
        initialWeek={selectedWeek}
        initialMonth={selectedMonth}
        weeklyReport={weeklyReport}
        monthlyReport={monthlyReport}
        discordExport={discordExport}
      />
    </div>
  );
}
