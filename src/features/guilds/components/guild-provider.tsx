"use client";

import { useEffect } from "react";
import { useGuildStore } from "@/features/guilds/store";
import type { GuildWithRole } from "@/types/database";

interface GuildProviderProps {
  guilds: GuildWithRole[];
  activeGuildId: string | null;
  children: React.ReactNode;
}

export function GuildProvider({
  guilds,
  activeGuildId,
  children,
}: GuildProviderProps) {
  const { setGuilds, setActiveGuildId } = useGuildStore();

  useEffect(() => {
    setGuilds(guilds);
    if (activeGuildId) {
      setActiveGuildId(activeGuildId);
    } else if (guilds[0]) {
      setActiveGuildId(guilds[0].id);
    }
  }, [guilds, activeGuildId, setGuilds, setActiveGuildId]);

  return <>{children}</>;
}
