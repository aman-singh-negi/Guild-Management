import type { Metadata } from "next";
import {
  getAnalyticsData,
  type AnalyticsPeriod,
} from "@/features/analytics/actions";
import { AnalyticsView } from "@/features/analytics/components/analytics-view";
import { EmptyState } from "@/components/layout/empty-state";
import { BarChart3 } from "lucide-react";

export const metadata: Metadata = {
  title: "Analytics | Guild Commander",
};

interface AnalyticsPageProps {
  searchParams: Promise<{ period?: string }>;
}

const VALID_PERIODS: AnalyticsPeriod[] = [
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
];

export default async function AnalyticsPage({
  searchParams,
}: AnalyticsPageProps) {
  const { period: periodParam } = await searchParams;
  const period = VALID_PERIODS.includes(periodParam as AnalyticsPeriod)
    ? (periodParam as AnalyticsPeriod)
    : "weekly";

  const data = await getAnalyticsData(period);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-muted-foreground">
          Track growth, hunts, events, and compliance over time.
        </p>
      </div>

      {data ? (
        <AnalyticsView data={data} />
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No guild selected"
          description="Join or create a guild to view analytics."
        />
      )}
    </div>
  );
}
