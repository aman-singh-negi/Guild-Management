"use client";

import Link from "next/link";
import { LogOut, Menu, Shield } from "lucide-react";
import { signOut } from "@/features/auth/actions";
import { GuildSwitcher } from "@/features/guilds/components/guild-switcher";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AppSidebar } from "./app-sidebar";

interface AppHeaderProps {
  userEmail?: string;
}

export function AppHeader({ userEmail }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-amber-500/10 bg-background/80 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <Sheet>
          <SheetTrigger className="lg:hidden">
            <Button variant="ghost" size="icon">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetHeader className="border-b border-amber-500/10 p-4">
              <SheetTitle className="flex items-center gap-2">
                <Shield className="size-5 text-amber-400" />
                Guild Commander
              </SheetTitle>
            </SheetHeader>
            <div className="p-2">
              <nav className="space-y-1">
                {[
                  { href: "/dashboard", label: "Dashboard" },
                  { href: "/members", label: "Members" },
                  { href: "/uploads", label: "Uploads" },
                  { href: "/reports", label: "Reports" },
                  { href: "/analytics", label: "Analytics" },
                  { href: "/settings", label: "Settings" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </SheetContent>
        </Sheet>
        <GuildSwitcher />
      </div>
      <div className="flex items-center gap-3">
        {userEmail && (
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {userEmail}
          </span>
        )}
        <form action={signOut}>
          <Button variant="ghost" size="icon" type="submit">
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
