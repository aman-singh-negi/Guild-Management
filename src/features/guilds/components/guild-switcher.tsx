"use client";

import { useTransition } from "react";
import { ChevronsUpDown, Shield } from "lucide-react";
import { setActiveGuild } from "@/features/guilds/actions";
import { useGuildStore } from "@/features/guilds/store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

export function GuildSwitcher() {
  const [isPending, startTransition] = useTransition();
  const { guilds, activeGuildId, setActiveGuildId } = useGuildStore();
  const activeGuild =
    guilds.find((g) => g.id === activeGuildId) ?? guilds[0] ?? null;

  if (!activeGuild) return null;

  const handleSwitch = (guildId: string) => {
    startTransition(async () => {
      await setActiveGuild(guildId);
      setActiveGuildId(guildId);
      window.location.reload();
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex"
        disabled={isPending}
      >
        <Button
          variant="outline"
          className="gap-2 border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10"
          disabled={isPending}
        >
          <Shield className="size-4 text-amber-400" />
          <span className="font-semibold tracking-wide">
            {activeGuild.tag}
          </span>
          <ChevronsUpDown className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Switch Guild</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {guilds.map((guild) => (
          <DropdownMenuItem
            key={guild.id}
            onClick={() => handleSwitch(guild.id)}
            className="flex items-center justify-between"
          >
            <span>
              <span className="font-semibold">{guild.tag}</span>
              <span className="ml-2 text-muted-foreground text-xs">
                {guild.name}
              </span>
            </span>
            {guild.id === activeGuild.id && (
              <Badge variant="secondary" className="text-xs">
                Active
              </Badge>
            )}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            window.location.href = "/dashboard?join=1";
          }}
        >
          Join another guild…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
