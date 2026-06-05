"use client";

import Link from "next/link";
import { LogOut, Menu, Shield } from "lucide-react";
import { signOut } from "@/features/auth/actions";
import { GuildSwitcher } from "@/features/guilds/components/guild-switcher";
import type { DiscordProfile } from "@/types/discord";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  discord?: DiscordProfile | null;
}

export function AppHeader({ discord }: AppHeaderProps) {
  const initials =
    discord?.displayName?.slice(0, 2).toUpperCase() ??
    discord?.username?.slice(0, 2).toUpperCase() ??
    "GC";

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
        {discord && (
          <div className="hidden items-center gap-2 sm:flex">
            <Avatar className="size-8">
              {discord.avatarUrl && (
                <AvatarImage
                  src={discord.avatarUrl}
                  alt={discord.displayName ?? "Discord avatar"}
                />
              )}
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="text-right text-sm leading-tight">
              <p className="font-medium">
                {discord.displayName ?? discord.username}
              </p>
              {discord.username && (
                <p className="text-xs text-muted-foreground">
                  @{discord.username}
                </p>
              )}
            </div>
          </div>
        )}
        <form action={signOut}>
          <Button variant="ghost" size="icon" type="submit" title="Sign out">
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </header>
  );
}
