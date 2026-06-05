import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";

export const metadata: Metadata = {
  title: "Reports | Guild Commander",
};

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Generate weekly, monthly, and Discord-ready guild reports.
        </p>
      </div>
      <EmptyState
        icon={FileText}
        title="Reports coming in Phase 3"
        description="Automated report generation will be available after upload and analytics are built."
      />
    </div>
  );
}
