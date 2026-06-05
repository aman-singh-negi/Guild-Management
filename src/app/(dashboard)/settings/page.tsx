import type { Metadata } from "next";
import { getActiveMembership } from "@/lib/permissions";
import { getGuildSettings } from "@/features/settings/actions";
import { GuildSettingsForm } from "@/features/settings/components/guild-settings-form";
import { EmptyState } from "@/components/layout/empty-state";
import { Settings } from "lucide-react";

export const metadata: Metadata = {
  title: "Settings | Guild Commander",
};

export default async function SettingsPage() {
  const [settings, membership] = await Promise.all([
    getGuildSettings(),
    getActiveMembership(),
  ]);

  const canEdit = membership?.role === "guild_leader";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Configure guild requirements and warning limits.
        </p>
      </div>

      {settings ? (
        <GuildSettingsForm settings={settings} canEdit={canEdit} />
      ) : (
        <EmptyState
          icon={Settings}
          title="No guild settings"
          description="Create or join a guild to configure settings."
        />
      )}
    </div>
  );
}
