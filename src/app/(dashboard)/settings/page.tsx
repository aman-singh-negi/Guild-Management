import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";

export const metadata: Metadata = {
  title: "Settings | Guild Commander",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Configure guild requirements and warning limits.
        </p>
      </div>
      <EmptyState
        icon={Settings}
        title="Settings coming soon"
        description="Guild requirement configuration will be available in a future phase."
      />
    </div>
  );
}
