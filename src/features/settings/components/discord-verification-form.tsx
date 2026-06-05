"use client";

import { useTransition } from "react";
import {
  ExternalLink,
  Loader2,
  MessageSquare,
  RefreshCw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  registerDiscordCommands,
  syncMyDiscordAccess,
  testDiscordReportPost,
  testDiscordVerification,
  updateDiscordVerificationSettings,
} from "@/features/settings/actions";
import type { GuildSettings } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DiscordVerificationFormProps {
  settings: GuildSettings;
  canEdit: boolean;
  botConfigured: boolean;
  botInviteUrl: string | null;
}

export function DiscordVerificationForm({
  settings,
  canEdit,
  botConfigured,
  botInviteUrl,
}: DiscordVerificationFormProps) {
  const [isPending, startTransition] = useTransition();
  const [isSyncing, startSync] = useTransition();
  const [isTesting, startTest] = useTransition();
  const [isPosting, startPost] = useTransition();
  const [isRegistering, startRegister] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await updateDiscordVerificationSettings(formData);
      if (result.error) toast.error(result.error);
      else toast.success("Discord verification settings saved");
    });
  };

  const handleSync = () => {
    startSync(async () => {
      const result = await syncMyDiscordAccess();
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Discord access synced");
    });
  };

  const handleTest = () => {
    startTest(async () => {
      const result = await testDiscordVerification();
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Verification successful");
    });
  };

  const handleTestPost = () => {
    startPost(async () => {
      const result = await testDiscordReportPost();
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Test report posted");
    });
  };

  const handleRegister = () => {
    startRegister(async () => {
      const result = await registerDiscordCommands();
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Commands registered");
    });
  };

  return (
    <div className="space-y-4">
      <Card className="border-amber-500/10 bg-card/60">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">Discord Server Verification</CardTitle>
            {settings.discord_verification_enabled ? (
              <Badge className="bg-emerald-500/20 text-emerald-300">Enabled</Badge>
            ) : (
              <Badge variant="secondary">Disabled</Badge>
            )}
            {!botConfigured && (
              <Badge variant="destructive">Bot token missing</Badge>
            )}
          </div>
          <CardDescription>
            R4/R5 officers with the matching Discord roles are granted access
            automatically on login — no invite code needed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="rounded-lg border border-border/50 bg-muted/20 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Setup (one-time)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Create a Discord application and bot in the Developer Portal.</li>
              <li>
                Enable <strong>Server Members Intent</strong> under Bot settings.
              </li>
              <li>
                Add <code className="text-xs">DISCORD_BOT_TOKEN</code> to Vercel
                environment variables.
              </li>
              {botInviteUrl && (
                <li>
                  <a
                    href={botInviteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-amber-400 hover:underline"
                  >
                    Invite the bot to your Discord server
                    <ExternalLink className="size-3" />
                  </a>
                </li>
              )}
              <li>
                Enable Developer Mode in Discord → right-click server &amp; roles
                → Copy ID for each field below.
              </li>
            </ol>
          </div>

          <form action={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="discord_guild_id">Discord Server ID</Label>
                <Input
                  id="discord_guild_id"
                  name="discord_guild_id"
                  placeholder="123456789012345678"
                  defaultValue={settings.discord_guild_id ?? ""}
                  disabled={!canEdit || isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discord_leader_role_id">R5 Leader Role ID</Label>
                <Input
                  id="discord_leader_role_id"
                  name="discord_leader_role_id"
                  placeholder="R5 role snowflake"
                  defaultValue={settings.discord_leader_role_id ?? ""}
                  disabled={!canEdit || isPending}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="discord_officer_role_id">R4 Officer Role ID</Label>
                <Input
                  id="discord_officer_role_id"
                  name="discord_officer_role_id"
                  placeholder="R4 role snowflake"
                  defaultValue={settings.discord_officer_role_id ?? ""}
                  disabled={!canEdit || isPending}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="discord_report_channel_id">
                  Report Channel ID
                </Label>
                <Input
                  id="discord_report_channel_id"
                  name="discord_report_channel_id"
                  placeholder="Channel where top-10 reports are posted"
                  defaultValue={settings.discord_report_channel_id ?? ""}
                  disabled={!canEdit || isPending}
                />
                <p className="text-xs text-muted-foreground">
                  Right-click your stats/hunts channel → Copy Channel ID. The bot
                  must be able to send messages there.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="discord_verification_enabled"
                defaultChecked={settings.discord_verification_enabled}
                disabled={!canEdit || isPending}
                className="size-4 rounded border-border"
              />
              Enable automatic Discord role verification on login
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="discord_auto_post_reports"
                defaultChecked={settings.discord_auto_post_reports}
                disabled={!canEdit || isPending}
                className="size-4 rounded border-border"
              />
              Auto-post top 10 leaderboards to Discord after stats/hunt uploads
            </label>

            {canEdit && (
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save Discord Settings
              </Button>
            )}
          </form>

          <div className="flex flex-wrap gap-2 border-t border-border/50 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSync}
              disabled={isSyncing || !botConfigured}
            >
              {isSyncing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              Sync My Access Now
            </Button>
            {canEdit && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRegister}
                  disabled={isRegistering || !botConfigured}
                >
                  {isRegistering ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  Register Slash Commands
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTest}
                  disabled={isTesting || !botConfigured}
                >
                  {isTesting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}
                  Test My Roles
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTestPost}
                  disabled={isPosting || !botConfigured}
                >
                  {isPosting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MessageSquare className="size-4" />
                  )}
                  Test Discord Report
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
