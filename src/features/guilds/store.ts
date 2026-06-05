import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GuildWithRole } from "@/types/database";

interface GuildStore {
  guilds: GuildWithRole[];
  activeGuildId: string | null;
  setGuilds: (guilds: GuildWithRole[]) => void;
  setActiveGuildId: (id: string) => void;
  getActiveGuild: () => GuildWithRole | null;
}

export const useGuildStore = create<GuildStore>()(
  persist(
    (set, get) => ({
      guilds: [],
      activeGuildId: null,
      setGuilds: (guilds) => set({ guilds }),
      setActiveGuildId: (id) => set({ activeGuildId: id }),
      getActiveGuild: () => {
        const { guilds, activeGuildId } = get();
        return guilds.find((g) => g.id === activeGuildId) ?? guilds[0] ?? null;
      },
    }),
    { name: "guild-commander-guild" }
  )
);
