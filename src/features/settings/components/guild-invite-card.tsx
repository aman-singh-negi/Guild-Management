"use client";

import { useState, useTransition } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { regenerateInviteCode } from "@/features/guilds/actions";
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

interface GuildInviteCardProps {
  guildTag: string;
  inviteCode: string;
  canManage: boolean;
}

export function GuildInviteCard({
  guildTag,
  inviteCode: initialCode,
  canManage,
}: GuildInviteCardProps) {
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const shareText = `Join our guild on Guild Commander\nTag: ${guildTag}\nInvite code: ${inviteCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      toast.success("Invite details copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleRegenerate = () => {
    startTransition(async () => {
      const result = await regenerateInviteCode();
      if (result.error) {
        toast.error(result.error);
      } else if (result.inviteCode) {
        setInviteCode(result.inviteCode);
        toast.success("New invite code generated");
      }
    });
  };

  if (!inviteCode) {
    return (
      <Card className="border-amber-500/10 bg-card/60">
        <CardHeader>
          <CardTitle className="text-base">Officer Access</CardTitle>
          <CardDescription>
            Run migration 004_guild_invite_codes.sql in Supabase to enable
            officer invite codes.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-amber-500/10 bg-card/60">
      <CardHeader>
        <CardTitle className="text-base">Officer Access</CardTitle>
        <CardDescription>
          Fallback if Discord verification is disabled. When verification is on,
          R4/R5 officers get access automatically on login.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Guild Tag</Label>
            <Input value={guildTag} readOnly />
          </div>
          <div className="space-y-2">
            <Label>Invite Code</Label>
            <Input value={inviteCode} readOnly className="font-mono uppercase" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            Copy for Discord
          </Button>
          {canManage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={isPending}
            >
              <RefreshCw className={`size-4 ${isPending ? "animate-spin" : ""}`} />
              Regenerate Code
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
