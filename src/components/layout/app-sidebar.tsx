"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Settings,
  Shield,
  Target,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/members", label: "Members", icon: Users },
  { href: "/uploads", label: "Upload Center", icon: Upload },
  { href: "/weekly-stats", label: "Weekly Stats", icon: TrendingUp },
  { href: "/monster-hunts", label: "Monster Hunts", icon: Target },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/recruitment", label: "Recruitment", icon: UserPlus },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 border-r border-amber-500/10 bg-sidebar lg:block">
      <div className="flex h-16 items-center gap-2 border-b border-amber-500/10 px-6">
        <Shield className="size-6 text-amber-400" />
        <div>
          <p className="text-sm font-bold tracking-wider text-amber-400">
            GUILD COMMANDER
          </p>
          <p className="text-[10px] text-muted-foreground">Lords Mobile OS</p>
        </div>
      </div>
      <nav className="space-y-1 p-4">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-amber-500/15 text-amber-300 shadow-[inset_0_0_20px_rgba(245,158,11,0.1)]"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
