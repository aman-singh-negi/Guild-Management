import { formatGrowth } from "@/lib/format";
import { cn } from "@/lib/utils";

interface GrowthValueProps {
  current: number;
  growth: number | null;
}

export function GrowthValue({ current, growth }: GrowthValueProps) {
  if (growth == null) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span
      className={cn(
        "font-medium",
        growth > 0 && "text-emerald-400",
        growth < 0 && "text-red-400"
      )}
    >
      {formatGrowth(current, current - growth)}
    </span>
  );
}
