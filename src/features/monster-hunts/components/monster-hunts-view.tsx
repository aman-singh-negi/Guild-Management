"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Target, TrendingUp, Users } from "lucide-react";
import type { MonsterHuntsSummary } from "@/features/reports/actions";
import { WeekSelector } from "@/components/layout/week-selector";
import { StatCard } from "@/components/layout/stat-card";
import { EmptyState } from "@/components/layout/empty-state";
import { GrowthValue } from "@/components/layout/growth-value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatGrowth, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

type SortKey = "huntCount" | "huntGrowth";

interface MonsterHuntsViewProps {
  weeks: string[];
  initialWeek: string;
  summary: MonsterHuntsSummary | null;
}

export function MonsterHuntsView({
  weeks,
  initialWeek,
  summary,
}: MonsterHuntsViewProps) {
  const [week, setWeek] = useState(initialWeek);
  const [sortKey, setSortKey] = useState<SortKey>("huntCount");
  const [sortDesc, setSortDesc] = useState(true);

  const handleWeekChange = (newWeek: string) => {
    setWeek(newWeek);
    window.location.href = `/monster-hunts?week=${newWeek}`;
  };

  const sortedRows = useMemo(() => {
    if (!summary) return [];
    const rows = [...summary.rows];
    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "huntGrowth") {
        cmp = (a.huntGrowth ?? -Infinity) - (b.huntGrowth ?? -Infinity);
      } else {
        cmp = a.huntCount - b.huntCount;
      }
      return sortDesc ? -cmp : cmp;
    });
    return rows;
  }, [summary, sortKey, sortDesc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDesc((d) => !d);
    else {
      setSortKey(key);
      setSortDesc(true);
    }
  };

  if (weeks.length === 0) {
    return (
      <EmptyState
        icon={Target}
        title="No hunt data yet"
        description="Upload a monster hunt Excel file from the Upload Center to get started."
      />
    );
  }

  return (
    <div className="space-y-6">
      <WeekSelector weeks={weeks} value={week} onChange={handleWeekChange} />

      {summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Hunts"
              value={formatNumber(summary.totalHunts)}
              icon={Target}
            />
            <StatCard
              title="Hunt Growth"
              value={
                summary.huntGrowth != null
                  ? formatGrowth(
                      summary.totalHunts,
                      summary.totalHunts - summary.huntGrowth
                    )
                  : "—"
              }
              subtitle={
                !summary.previousWeek ? "Need prior week data" : undefined
              }
              trend={
                summary.huntGrowth != null && summary.huntGrowth > 0
                  ? "up"
                  : summary.huntGrowth != null && summary.huntGrowth < 0
                    ? "down"
                    : "neutral"
              }
              icon={TrendingUp}
            />
            <StatCard
              title="Average per Member"
              value={summary.averageHunts}
              icon={Users}
            />
            <StatCard
              title="Below Requirement"
              value={summary.failedCount}
              subtitle={`Min ${summary.minimumHunts} hunts · ${summary.participationRate}% participated`}
              trend={summary.failedCount > 0 ? "down" : "up"}
              icon={Target}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-amber-500/10 bg-card/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>Player</TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Hunts"
                      active={sortKey === "huntCount"}
                      onClick={() => toggleSort("huntCount")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Hunts Δ"
                      active={sortKey === "huntGrowth"}
                      onClick={() => toggleSort("huntGrowth")}
                    />
                  </TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((row, i) => (
                  <TableRow key={row.memberId}>
                    <TableCell className="text-muted-foreground">
                      {i + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      {row.playerName}
                    </TableCell>
                    <TableCell className="text-right font-medium text-amber-400">
                      {row.huntCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <GrowthValue
                        current={row.huntCount}
                        growth={row.huntGrowth}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={row.meetsRequirement ? "default" : "destructive"}
                      >
                        {row.meetsRequirement ? "Pass" : "Fail"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <EmptyState
          icon={Target}
          title="No data for this week"
          description="Select a different week or upload hunt data for this period."
        />
      )}
    </div>
  );
}

function SortButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("-mr-2 h-8", active && "text-amber-400")}
      onClick={onClick}
    >
      {label}
      <ArrowUpDown className="size-3" />
    </Button>
  );
}
