"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Crown, TrendingUp } from "lucide-react";
import type { WeeklyStatsSummary } from "@/features/reports/actions";
import { WeekSelector } from "@/components/layout/week-selector";
import { StatCard } from "@/components/layout/stat-card";
import { EmptyState } from "@/components/layout/empty-state";
import { GrowthValue } from "@/components/layout/growth-value";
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

type SortKey =
  | "playerName"
  | "might"
  | "kills"
  | "destroyedMight"
  | "mightGrowth"
  | "killGrowth"
  | "destroyedGrowth";

interface WeeklyStatsViewProps {
  weeks: string[];
  initialWeek: string;
  summary: WeeklyStatsSummary | null;
}

export function WeeklyStatsView({
  weeks,
  initialWeek,
  summary,
}: WeeklyStatsViewProps) {
  const [week, setWeek] = useState(initialWeek);
  const [sortKey, setSortKey] = useState<SortKey>("mightGrowth");
  const [sortDesc, setSortDesc] = useState(true);

  const handleWeekChange = (newWeek: string) => {
    setWeek(newWeek);
    window.location.href = `/weekly-stats?week=${newWeek}`;
  };

  const sortedRows = useMemo(() => {
    if (!summary) return [];
    const rows = [...summary.rows];
    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "playerName") {
        cmp = a.playerName.localeCompare(b.playerName);
      } else if (
        sortKey === "mightGrowth" ||
        sortKey === "killGrowth" ||
        sortKey === "destroyedGrowth"
      ) {
        cmp = (a[sortKey] ?? -Infinity) - (b[sortKey] ?? -Infinity);
      } else {
        cmp = a[sortKey] - b[sortKey];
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
        icon={TrendingUp}
        title="No weekly stats yet"
        description="Upload a weekly stats Excel file from the Upload Center to get started."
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
              title="Total Might"
              value={formatNumber(summary.totalMight)}
              icon={Crown}
            />
            <StatCard
              title="Weekly Growth"
              value={
                summary.mightGrowth != null
                  ? formatGrowth(
                      summary.totalMight,
                      summary.totalMight - summary.mightGrowth
                    )
                  : "—"
              }
              subtitle={
                !summary.previousWeek ? "Need prior week data" : undefined
              }
              trend={
                summary.mightGrowth != null && summary.mightGrowth > 0
                  ? "up"
                  : summary.mightGrowth != null && summary.mightGrowth < 0
                    ? "down"
                    : "neutral"
              }
              icon={TrendingUp}
            />
            <StatCard
              title="Total Kills"
              value={formatNumber(summary.totalKills)}
              icon={TrendingUp}
            />
            <StatCard
              title="Kill Growth"
              value={
                summary.killGrowth != null
                  ? formatGrowth(
                      summary.totalKills,
                      summary.totalKills - summary.killGrowth
                    )
                  : "—"
              }
              subtitle={
                !summary.previousWeek ? "Need prior week data" : undefined
              }
              trend={
                summary.killGrowth != null && summary.killGrowth > 0
                  ? "up"
                  : summary.killGrowth != null && summary.killGrowth < 0
                    ? "down"
                    : "neutral"
              }
              icon={TrendingUp}
            />
            <StatCard
              title="Destroyed Might"
              value={formatNumber(summary.totalDestroyed)}
              icon={Crown}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-amber-500/10 bg-card/60">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortButton
                      label="Player"
                      active={sortKey === "playerName"}
                      onClick={() => toggleSort("playerName")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Might"
                      active={sortKey === "might"}
                      onClick={() => toggleSort("might")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Might Δ"
                      active={sortKey === "mightGrowth"}
                      onClick={() => toggleSort("mightGrowth")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Kills"
                      active={sortKey === "kills"}
                      onClick={() => toggleSort("kills")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Kills Δ"
                      active={sortKey === "killGrowth"}
                      onClick={() => toggleSort("killGrowth")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Destroyed"
                      active={sortKey === "destroyedMight"}
                      onClick={() => toggleSort("destroyedMight")}
                    />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton
                      label="Destroyed Δ"
                      active={sortKey === "destroyedGrowth"}
                      onClick={() => toggleSort("destroyedGrowth")}
                    />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((row) => (
                  <TableRow key={row.memberId}>
                    <TableCell className="font-medium">
                      {row.playerName}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(row.might)}
                    </TableCell>
                    <TableCell className="text-right">
                      <GrowthValue current={row.might} growth={row.mightGrowth} />
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(row.kills)}
                    </TableCell>
                    <TableCell className="text-right">
                      <GrowthValue current={row.kills} growth={row.killGrowth} />
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(row.destroyedMight)}
                    </TableCell>
                    <TableCell className="text-right">
                      <GrowthValue
                        current={row.destroyedMight}
                        growth={row.destroyedGrowth}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <EmptyState
          icon={TrendingUp}
          title="No data for this week"
          description="Select a different week or upload stats for this period."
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
      className={cn("-ml-2 h-8", active && "text-amber-400")}
      onClick={onClick}
    >
      {label}
      <ArrowUpDown className="size-3" />
    </Button>
  );
}
