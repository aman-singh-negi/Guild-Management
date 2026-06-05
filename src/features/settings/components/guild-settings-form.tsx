"use client";

import { useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateGuildSettings } from "@/features/settings/actions";
import type { GuildSettings } from "@/types/database";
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

interface GuildSettingsFormProps {
  settings: GuildSettings;
  canEdit: boolean;
}

export function GuildSettingsForm({
  settings,
  canEdit,
}: GuildSettingsFormProps) {
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      const result = await updateGuildSettings(formData);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Settings saved");
      }
    });
  };

  return (
    <form action={handleSubmit}>
      <Card className="border-amber-500/10 bg-card/60">
        <CardHeader>
          <CardTitle className="text-base">Guild Requirements</CardTitle>
          <CardDescription>
            Used for compliance tracking in reports and the dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="minimum_hunts">Minimum Weekly Hunts</Label>
            <Input
              id="minimum_hunts"
              name="minimum_hunts"
              type="number"
              min={0}
              defaultValue={settings.minimum_hunts}
              disabled={!canEdit || isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="minimum_guild_fest_points">
              Minimum Guild Fest Points
            </Label>
            <Input
              id="minimum_guild_fest_points"
              name="minimum_guild_fest_points"
              type="number"
              min={0}
              defaultValue={settings.minimum_guild_fest_points}
              disabled={!canEdit || isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="minimum_dragon_arena_attendance">
              Minimum Dragon Arena Attendance
            </Label>
            <Input
              id="minimum_dragon_arena_attendance"
              name="minimum_dragon_arena_attendance"
              type="number"
              min={0}
              defaultValue={settings.minimum_dragon_arena_attendance}
              disabled={!canEdit || isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="warning_limit">Warning Limit</Label>
            <Input
              id="warning_limit"
              name="warning_limit"
              type="number"
              min={1}
              max={10}
              defaultValue={settings.warning_limit}
              disabled={!canEdit || isPending}
            />
          </div>
          {canEdit && (
            <div className="sm:col-span-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Save className="size-4" />
                )}
                Save Settings
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </form>
  );
}
