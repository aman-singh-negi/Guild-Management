"use client";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface WeekSelectorProps {
  weeks: string[];
  value: string;
  onChange: (week: string) => void;
  label?: string;
}

function formatWeekLabel(week: string): string {
  const date = new Date(`${week}T00:00:00`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function WeekSelector({
  weeks,
  value,
  onChange,
  label = "Week Starting",
}: WeekSelectorProps) {
  if (weeks.length === 0) return null;

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={value}
        onValueChange={(v) => v && onChange(v)}
      >
        <SelectTrigger className="w-full sm:w-56">
          <SelectValue placeholder="Select week" />
        </SelectTrigger>
        <SelectContent>
          {weeks.map((week) => (
            <SelectItem key={week} value={week}>
              {formatWeekLabel(week)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
