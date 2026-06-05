import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, Crown, Swords, Target, TrendingUp } from "lucide-react";
import { getMemberById } from "@/features/members/actions";
import { formatNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/layout/empty-state";

interface MemberProfilePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: MemberProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const data = await getMemberById(id);
  return {
    title: data
      ? `${data.member.player_name} | Guild Commander`
      : "Member | Guild Commander",
  };
}

export default async function MemberProfilePage({
  params,
}: MemberProfilePageProps) {
  const { id } = await params;
  const data = await getMemberById(id);

  if (!data) notFound();

  const { member, stats, hunts, warnings, badges } = data;
  const latest = stats[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/members"
          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{member.player_name}</h1>
          <div className="flex items-center gap-2 text-muted-foreground">
            {member.rank && <span>Rank {member.rank}</span>}
            <Badge variant={member.active ? "default" : "secondary"}>
              {member.active ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Crown className="size-4 text-amber-400" />
              Current Might
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatNumber(latest?.might ?? null)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Swords className="size-4 text-amber-400" />
              Current Kills
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatNumber(latest?.kills ?? null)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <TrendingUp className="size-4 text-amber-400" />
              Destroyed Might
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {formatNumber(latest?.destroyed_might ?? null)}
            </p>
          </CardContent>
        </Card>
      </div>

      {badges.length > 0 && (
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Award className="size-4 text-amber-400" />
              Achievements
            </CardTitle>
            <CardDescription>Earned badges and weekly honors</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {badges.map((badge) => (
                <Badge
                  key={badge.id}
                  variant="secondary"
                  className="border-amber-500/20 bg-amber-500/10 text-amber-100"
                >
                  {badge.badge_name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Stats History</CardTitle>
            <CardDescription>Weekly might and kill records</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.length > 0 ? (
              <div className="space-y-2">
                {stats.slice(0, 8).map((stat) => (
                  <div
                    key={stat.id}
                    className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                  >
                    <span className="text-muted-foreground">
                      {stat.week_start}
                    </span>
                    <span>
                      {formatNumber(stat.might)} might ·{" "}
                      {formatNumber(stat.kills)} kills
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="No stats yet"
                description="Upload weekly stats to see growth history."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Hunt History</CardTitle>
            <CardDescription>Weekly monster hunt counts</CardDescription>
          </CardHeader>
          <CardContent>
            {hunts.length > 0 ? (
              <div className="space-y-2">
                {hunts.slice(0, 8).map((hunt) => (
                  <div
                    key={hunt.id}
                    className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                  >
                    <span className="text-muted-foreground">
                      {hunt.week_start}
                    </span>
                    <span>{hunt.hunt_count} hunts</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Target}
                title="No hunt data"
                description="Upload monster hunt reports to see history."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>

        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Warnings</CardTitle>
            <CardDescription>Disciplinary record</CardDescription>
          </CardHeader>
          <CardContent>
            {warnings.length > 0 ? (
              <div className="space-y-2">
                {warnings.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm"
                  >
                    <p>{w.reason}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(w.issued_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Crown}
                title="No warnings"
                description="This member has a clean record."
                className="py-8"
              />
            )}
          </CardContent>
        </Card>
      </div>

      {member.notes && (
        <Card className="border-amber-500/10 bg-card/60">
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{member.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
