import type { Metadata } from "next";
import {
  AlertTriangle,
  Crown,
  Swords,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { getActiveGuild, getUserGuilds } from "@/features/guilds/actions";
import {
  getDashboardStats,
  formatNumber,
} from "@/features/dashboard/actions";
import { getMembers } from "@/features/members/actions";
import { getComplianceFailures } from "@/features/reports/actions";
import { CreateGuildForm } from "@/features/guilds/components/create-guild-form";
import { JoinGuildForm } from "@/features/guilds/components/join-guild-form";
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

interface DashboardPageProps {
  searchParams: Promise<{ join?: string }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const { join } = await searchParams;
  const guilds = await getUserGuilds();

  if (join === "1") {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-12">
        <div>
          <h1 className="text-2xl font-bold">Join a Guild</h1>
          <p className="text-muted-foreground">
            Enter the tag and invite code from your R5 leader.
          </p>
        </div>
        <JoinGuildForm />
      </div>
    );
  }

  if (guilds.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 py-12">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Get Started</h1>
          <p className="mt-2 text-muted-foreground">
            R5 leaders create a guild workspace. R4 officers join with an invite
            code from their leader.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <CreateGuildForm />
          <JoinGuildForm />
        </div>
      </div>
    );
  }

  const activeGuild = await getActiveGuild();
  const stats = await getDashboardStats(activeGuild!.id);
  const [complianceFailures, members] = await Promise.all([
    stats.latestWeek
      ? getComplianceFailures(stats.latestWeek)
      : Promise.resolve([]),
    getMembers(),
  ]);
  const atWarningLimit = members.filter((m) => m.at_warning_limit);

  const supabase = await createClient();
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
          {stats.latestWeek && (
            <span className="text-xs"> · Week of {stats.latestWeek}</span>
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Members"
          value={stats.memberCount}
          icon={Users}
        />
        <StatCard
          title="Guild Might"
          value={
            stats.totalMight != null ? formatNumber(stats.totalMight) : "—"
          }
          subtitle={
            stats.totalMight == null ? "Upload weekly stats" : undefined
          }
          icon={Crown}
        />
        <StatCard
          title="Weekly Growth"
          value={stats.weeklyGrowth ?? "—"}
          subtitle={
            !stats.weeklyGrowth ? "Upload 2+ weeks of stats" : undefined
          }
          trend={
            stats.weeklyGrowth?.startsWith("+")
              ? "up"
              : stats.weeklyGrowth?.startsWith("-")
                ? "down"
                : "neutral"
          }
          icon={TrendingUp}
        />
        <StatCard
          title="Weekly Hunts"
          value={
            stats.weeklyHunts != null ? formatNumber(stats.weeklyHunts) : "—"
          }
          subtitle={
            stats.weeklyHunts == null ? "Upload hunt reports" : undefined
          }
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
            {stats.topHunters.length > 0 ? (
              <ul className="space-y-2">
                {stats.topHunters.map((hunter, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                  >
                    <span>
                      {i + 1}. {hunter.name}
                    </span>
                    <span className="font-medium text-amber-400">
                      {hunter.hunts} hunts
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Target}
                title="No hunt data yet"
                description="Upload a monster hunt report to see top hunters."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4 text-destructive" />
              At Warning Limit
            </CardTitle>
            <CardDescription>
              Members who reached the configured warning threshold
            </CardDescription>
          </CardHeader>
          <CardContent>
            {atWarningLimit.length > 0 ? (
              <ul className="space-y-2">
                {atWarningLimit.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm"
                  >
                    <span>{member.player_name}</span>
                    <span className="font-medium text-destructive">
                      {member.warning_count} warnings
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Users}
                title="No members at limit"
                description="Members who reach the warning limit in Settings will appear here."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Swords className="size-4 text-amber-400" />
              Members Below Requirements
            </CardTitle>
            <CardDescription>Compliance monitoring</CardDescription>
          </CardHeader>
          <CardContent>
            {complianceFailures.length > 0 ? (
              <ul className="space-y-2">
                {complianceFailures.map((f) => (
                  <li
                    key={f.playerName}
                    className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm"
                  >
                    <span>{f.playerName}</span>
                    <span className="text-muted-foreground">
                      {f.huntCount}/{f.required} hunts
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Users}
                title="All clear"
                description="Configure hunt requirements in Settings, then upload hunt reports to track compliance."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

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
    </div>
  );
}
