import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
import {
  getActiveGuild,
  getActiveGuildId,
  getUserGuilds,
} from "@/features/guilds/actions";
import { GuildProvider } from "@/features/guilds/components/guild-provider";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const guilds = await getUserGuilds();
  const activeGuild = await getActiveGuild();
  const activeGuildId = await getActiveGuildId();

  return (
    <GuildProvider guilds={guilds} activeGuildId={activeGuildId}>
      <div className="flex min-h-screen">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <AppHeader userEmail={user.email} />
          <main className="flex-1 overflow-auto p-4 lg:p-6">
            {children}
          </main>
        </div>
      </div>
    </GuildProvider>
  );
}
