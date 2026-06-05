import type { Metadata } from "next";
import {
  getAvailableWeeks,
  getMonsterHuntsSummary,
} from "@/features/reports/actions";
import { MonsterHuntsView } from "@/features/monster-hunts/components/monster-hunts-view";

export const metadata: Metadata = {
  title: "Monster Hunts | Guild Commander",
};

interface MonsterHuntsPageProps {
  searchParams: Promise<{ week?: string }>;
}

export default async function MonsterHuntsPage({
  searchParams,
}: MonsterHuntsPageProps) {
  const { week: weekParam } = await searchParams;
  const weeks = await getAvailableWeeks("hunts");
  const selectedWeek = weekParam ?? weeks[0] ?? "";
  const summary = selectedWeek
    ? await getMonsterHuntsSummary(selectedWeek)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Monster Hunts</h1>
        <p className="text-muted-foreground">
          Rank hunters, compare week-over-week hunt changes, and monitor compliance.
        </p>
      </div>
      <MonsterHuntsView
        weeks={weeks}
        initialWeek={selectedWeek}
        summary={summary}
      />
    </div>
  );
}
