"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { joinGuild } from "@/features/guilds/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function JoinGuildForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await joinGuild(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <Card className="border-amber-500/20 bg-card/50 backdrop-blur">
      <CardHeader>
        <CardTitle>Join Your Guild</CardTitle>
        <CardDescription>
          R4 officers: enter the guild tag and invite code from your R5 leader
          to access shared stats, uploads, and reports.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="join-tag">Guild Tag</Label>
            <Input
              id="join-tag"
              name="tag"
              placeholder="MK_"
              maxLength={6}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="invite_code">Invite Code</Label>
            <Input
              id="invite_code"
              name="invite_code"
              placeholder="AB12CD34"
              maxLength={8}
              className="uppercase"
              required
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" variant="secondary" disabled={isPending}>
            {isPending ? "Joining..." : "Join as R4 Officer"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
