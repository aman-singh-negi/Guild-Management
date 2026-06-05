import type { Metadata } from "next";
import {
  Crown,
  Swords,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { getActiveGuild, getUserGuilds } from "@/features/guilds/actions";
import { CreateGuildForm } from "@/features/guilds/components/create-guild-form";
import { StatCard } from "@/components/layout/stat-card";
import { EmptyState } from "@/components/layout/empty-state";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard | Guild Commander",
};

export default async function DashboardPage() {
  const guilds = await getUserGuilds();

  if (guilds.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <CreateGuildForm />
      </div>
    );
  }

  const activeGuild = await getActiveGuild();
  const supabase = await createClient();

  const { count: memberCount } = await supabase
    .from("members")
    .select("*", { count: "exact", head: true })
    .eq("guild_id", activeGuild!.id)
    .eq("active", true);

  const { data: recentUploads } = await supabase
    .from("uploads")
    .select("file_name, file_type, uploaded_at")
    .eq("guild_id", activeGuild!.id)
    .order("uploaded_at", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {activeGuild?.name}
        </h1>
        <p className="text-muted-foreground">
          Guild overview for{" "}
          <span className="font-semibold text-amber-400">
            [{activeGuild?.tag}]
          </span>
          {activeGuild?.kingdom && ` · Kingdom ${activeGuild.kingdom}`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Members"
          value={memberCount ?? 0}
          icon={Users}
        />
        <StatCard
          title="Guild Might"
          value="—"
          subtitle="Upload weekly stats"
          icon={Crown}
        />
        <StatCard
          title="Weekly Growth"
          value="—"
          subtitle="Upload weekly stats"
          icon={TrendingUp}
        />
        <StatCard
          title="Weekly Hunts"
          value="—"
          subtitle="Upload hunt reports"
          icon={Target}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="size-4 text-amber-400" />
              Top Hunters
            </CardTitle>
            <CardDescription>This week&apos;s monster hunt leaders</CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Target}
              title="No hunt data yet"
              description="Upload a monster hunt report to see top hunters."
              className="py-8"
            />
          </CardContent>
        </Card>

        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Swords className="size-4 text-amber-400" />
              Members Below Requirements
            </CardTitle>
            <CardDescription>Compliance monitoring</CardDescription>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={Users}
              title="All clear"
              description="Configure requirements in Settings, then upload reports to track compliance."
              className="py-8"
            />
          </CardContent>
        </Card>
      </div>

      <Card className="border-amber-500/10 bg-card/60">
        <CardHeader>
          <CardTitle className="text-base">Recent Uploads</CardTitle>
        </CardHeader>
        <CardContent>
          {recentUploads && recentUploads.length > 0 ? (
            <ul className="space-y-2">
              {recentUploads.map((upload, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                >
                  <span>{upload.file_name}</span>
                  <span className="text-muted-foreground">
                    {upload.file_type}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Target}
              title="No uploads yet"
              description="Head to Upload Center to import your first Excel report."
              className="py-8"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
