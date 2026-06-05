"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createGuild } from "@/features/guilds/actions";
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

export function CreateGuildForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await createGuild(formData);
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
        <CardTitle>Create Your Guild</CardTitle>
        <CardDescription>
          R5 leaders: create your guild workspace, then share the invite code
          from Settings with your R4 officers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Guild Name</Label>
            <Input
              id="name"
              name="name"
              placeholder="Warriors of the Realm"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tag">Guild Tag</Label>
            <Input
              id="tag"
              name="tag"
              placeholder="WAR"
              maxLength={6}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kingdom">Kingdom (optional)</Label>
            <Input id="kingdom" name="kingdom" placeholder="K123" />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Creating..." : "Create Guild"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
