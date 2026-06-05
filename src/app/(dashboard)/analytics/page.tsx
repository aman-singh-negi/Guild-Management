import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";

export const metadata: Metadata = {
  title: "Analytics | Guild Commander",
};

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics</h1>
        <p className="text-muted-foreground">
          Track growth, hunts, and event participation over time.
        </p>
      </div>
      <EmptyState
        icon={BarChart3}
        title="Analytics coming in Phase 4"
        description="Interactive charts with weekly, monthly, and yearly filters will be built next."
      />
    </div>
  );
}
