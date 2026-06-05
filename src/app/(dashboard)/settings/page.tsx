import type { Metadata } from "next";
import { getActiveMembership } from "@/lib/permissions";
import { getActiveGuild } from "@/features/guilds/actions";
import { getGuildSettings } from "@/features/settings/actions";
import { DiscordVerificationForm } from "@/features/settings/components/discord-verification-form";
import { GuildInviteCard } from "@/features/settings/components/guild-invite-card";
import { GuildSettingsForm } from "@/features/settings/components/guild-settings-form";
import { getDiscordBotInviteUrl } from "@/lib/discord/api";
import {
  getDiscordClientId,
  isDiscordVerificationConfigured,
} from "@/lib/env";
import { EmptyState } from "@/components/layout/empty-state";
import { Settings } from "lucide-react";

export const metadata: Metadata = {
  title: "Settings | Guild Commander",
};

export default async function SettingsPage() {
  const [settings, membership, activeGuild] = await Promise.all([
    getGuildSettings(),
    getActiveMembership(),
    getActiveGuild(),
  ]);

  const canEdit = membership?.role === "guild_leader";
  const botConfigured = isDiscordVerificationConfigured();
  const clientId = getDiscordClientId();
  const botInviteUrl = clientId ? getDiscordBotInviteUrl(clientId) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">
          Configure guild requirements and warning limits.
        </p>
      </div>

      {settings && activeGuild ? (
        <div className="space-y-6">
          <DiscordVerificationForm
            settings={settings}
            canEdit={canEdit}
            botConfigured={botConfigured}
            botInviteUrl={botInviteUrl}
          />
          <GuildInviteCard
            guildTag={activeGuild.tag}
            inviteCode={settings.invite_code}
            canManage={canEdit}
          />
          <GuildSettingsForm settings={settings} canEdit={canEdit} />
        </div>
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
