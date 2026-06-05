"use client";

import { useState, useTransition } from "react";
import { Check, Copy, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type {
  MonthlyReportData,
  WeeklyReportData,
} from "@/features/reports/generator";
import { WeekSelector } from "@/components/layout/week-selector";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface WeeklyReport extends WeeklyReportData {
  narrative: string;
}

interface MonthlyReport extends MonthlyReportData {
  narrative: string;
}

interface ReportsViewProps {
  weeks: string[];
  months: string[];
  initialWeek: string;
  initialMonth: string;
  weeklyReport: WeeklyReport | null;
  monthlyReport: MonthlyReport | null;
  discordExport: string | null;
}

function formatMonthLabel(yearMonth: string): string {
  return new Date(`${yearMonth}-01`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleCopy}>
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

export function ReportsView({
  weeks,
  months,
  initialWeek,
  initialMonth,
  weeklyReport,
  monthlyReport,
  discordExport,
}: ReportsViewProps) {
  const [isPending, startTransition] = useTransition();

  const navigate = (params: Record<string, string>) => {
    const search = new URLSearchParams(params);
    startTransition(() => {
      window.location.href = `/reports?${search.toString()}`;
    });
  };

  if (weeks.length === 0 && months.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No data for reports"
        description="Upload weekly stats and hunt reports first, then return here to generate guild reports."
      />
    );
  }

  return (
    <Tabs defaultValue="weekly">
      <TabsList>
        <TabsTrigger value="weekly">Weekly Report</TabsTrigger>
        <TabsTrigger value="monthly">Monthly Report</TabsTrigger>
        <TabsTrigger value="discord">Discord Export</TabsTrigger>
      </TabsList>

      <TabsContent value="weekly" className="mt-6 space-y-6">
        <div className="flex flex-wrap items-end gap-4">
          <WeekSelector
            weeks={weeks}
            value={initialWeek}
            onChange={(week) => navigate({ week, month: initialMonth })}
          />
          {isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </div>

        {weeklyReport ? (
          <div className="space-y-4">
            <Card className="border-amber-500/10 bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">
                  [{weeklyReport.guildTag}] {weeklyReport.guildName}
                </CardTitle>
                <CardDescription>Week of {weeklyReport.weekStart}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-sm leading-relaxed">
                  {weeklyReport.narrative}
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ReportSection title="Guild Growth">
                    <p className="text-2xl font-bold text-amber-400">
                      {weeklyReport.mightGrowth ?? "—"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Total might: {weeklyReport.totalMight}
                    </p>
                  </ReportSection>
                  <ReportSection title="Top Hunters">
                    <RankingList
                      items={weeklyReport.topHunters.map(
                        (h) => `${h.name} — ${h.hunts} hunts`
                      )}
                      empty="No hunt data"
                    />
                  </ReportSection>
                  <ReportSection title="Top Growth">
                    <RankingList
                      items={weeklyReport.topGrowth.map(
                        (g) => `${g.name} ${g.growth}`
                      )}
                      empty="Need 2+ weeks of stats"
                    />
                  </ReportSection>
                  {weeklyReport.minimumHunts > 0 && (
                    <ReportSection title="Failed Requirements">
                      {weeklyReport.failedRequirements.length === 0 ? (
                        <Badge>All clear</Badge>
                      ) : (
                        <ul className="space-y-1 text-sm">
                          {weeklyReport.failedRequirements.map((name) => (
                            <li key={name} className="text-red-400">
                              {name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </ReportSection>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <EmptyState
            icon={FileText}
            title="No weekly report data"
            description="Upload weekly stats for the selected week."
          />
        )}
      </TabsContent>

      <TabsContent value="monthly" className="mt-6 space-y-6">
        <div className="space-y-2">
          <Label>Month</Label>
          <Select
            value={initialMonth}
            onValueChange={(month) =>
              month && navigate({ week: initialWeek, month })
            }
          >
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m} value={m}>
                  {formatMonthLabel(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {monthlyReport ? (
          <Card className="border-amber-500/10 bg-card/60">
            <CardHeader>
              <CardTitle className="text-base">
                {formatMonthLabel(monthlyReport.yearMonth)}
              </CardTitle>
              <CardDescription>
                {monthlyReport.weeksTracked} week(s) tracked
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 text-sm leading-relaxed">
                {monthlyReport.narrative}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <ReportSection title="Monthly Growth">
                  <p className="text-2xl font-bold text-amber-400">
                    {monthlyReport.monthlyMightGrowth}
                  </p>
                </ReportSection>
                <ReportSection title="Avg Weekly Hunts">
                  <p className="text-2xl font-bold">
                    {monthlyReport.averageWeeklyHunts ?? "—"}
                  </p>
                </ReportSection>
                <ReportSection title="Best Performers" className="sm:col-span-2">
                  <RankingList
                    items={monthlyReport.bestPerformers.map(
                      (p, i) => `${i + 1}. ${p.name} ${p.growth}`
                    )}
                    empty="Not enough data"
                  />
                </ReportSection>
              </div>
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={FileText}
            title="No monthly report data"
            description="Upload stats across multiple weeks in this month."
          />
        )}
      </TabsContent>

      <TabsContent value="discord" className="mt-6 space-y-6">
        <div className="flex flex-wrap items-end gap-4">
          <WeekSelector
            weeks={weeks}
            value={initialWeek}
            onChange={(week) => navigate({ week, month: initialMonth })}
          />
          {discordExport && <CopyButton text={discordExport} />}
        </div>

        {discordExport ? (
          <Card className="border-amber-500/10 bg-card/60">
            <CardHeader>
              <CardTitle className="text-base">Discord Preview</CardTitle>
              <CardDescription>
                Copy and paste into your guild Discord channel
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="whitespace-pre-wrap rounded-lg border border-border/50 bg-muted/30 p-4 font-mono text-sm leading-relaxed">
                {discordExport}
              </pre>
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={FileText}
            title="No export available"
            description="Upload weekly stats for the selected week."
          />
        )}
      </TabsContent>
    </Tabs>
  );
}

function ReportSection({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

function RankingList({
  items,
  empty,
}: {
  items: string[];
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ol className="space-y-1 text-sm">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}
