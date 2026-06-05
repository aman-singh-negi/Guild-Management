"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  Search,
} from "lucide-react";
import type { MemberWithStats } from "@/features/members/actions";
import { MemberFormDialog } from "./member-form-dialog";
import { WarningDialog } from "./warning-dialog";
import { formatNumber } from "@/lib/format";
import { canManageGuild } from "@/lib/roles";
import type { GuildRole } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SortKey = "player_name" | "rank" | "current_might" | "current_kills";
type SortDir = "asc" | "desc";
type StatusFilter = "all" | "active" | "inactive";

interface MembersTableProps {
  members: MemberWithStats[];
  userRole: GuildRole;
}

export function MembersTable({ members, userRole }: MembersTableProps) {
  const router = useRouter();
  const canManage = canManageGuild(userRole);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("player_name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const [formOpen, setFormOpen] = useState(false);
  const [editMember, setEditMember] = useState<MemberWithStats | null>(null);
  const [warningMember, setWarningMember] = useState<MemberWithStats | null>(
    null
  );

  const filtered = useMemo(() => {
    let result = [...members];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (m) =>
          m.player_name.toLowerCase().includes(q) ||
          (m.rank?.toLowerCase().includes(q) ?? false)
      );
    }

    if (statusFilter === "active") result = result.filter((m) => m.active);
    if (statusFilter === "inactive") result = result.filter((m) => !m.active);

    result.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "player_name") {
        cmp = a.player_name.localeCompare(b.player_name);
      } else if (sortKey === "rank") {
        cmp = (a.rank ?? "").localeCompare(b.rank ?? "");
      } else if (sortKey === "current_might") {
        cmp = (a.current_might ?? 0) - (b.current_might ?? 0);
      } else if (sortKey === "current_kills") {
        cmp = (a.current_kills ?? 0) - (b.current_kills ?? 0);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [members, search, statusFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleRefresh = () => router.refresh();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {canManage && (
          <Button
            onClick={() => {
              setEditMember(null);
              setFormOpen(true);
            }}
            className="gap-2"
          >
            <Plus className="size-4" />
            Add Member
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-amber-500/10 bg-card/60">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <button
                  type="button"
                  onClick={() => toggleSort("player_name")}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Name <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  onClick={() => toggleSort("rank")}
                  className="flex items-center gap-1 hover:text-foreground"
                >
                  Rank <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead className="text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("current_might")}
                  className="ml-auto flex items-center gap-1 hover:text-foreground"
                >
                  Might <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead className="text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("current_kills")}
                  className="ml-auto flex items-center gap-1 hover:text-foreground"
                >
                  Kills <ArrowUpDown className="size-3" />
                </button>
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Warnings</TableHead>
              {canManage && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManage ? 7 : 6}
                  className="py-12 text-center text-muted-foreground"
                >
                  {members.length === 0
                    ? "No members yet. Add your first member or import via Upload Center."
                    : "No members match your search."}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((member) => (
                <TableRow
                  key={member.id}
                  className={
                    member.at_warning_limit
                      ? "bg-destructive/5 hover:bg-destructive/10"
                      : undefined
                  }
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {member.at_warning_limit && (
                        <AlertTriangle className="size-4 shrink-0 text-destructive" />
                      )}
                      {member.player_name}
                    </div>
                  </TableCell>
                  <TableCell>{member.rank ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {formatNumber(member.current_might)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(member.current_kills)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.active ? "default" : "secondary"}>
                      {member.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {member.warning_count > 0 ? (
                      <Badge
                        variant={
                          member.at_warning_limit ? "destructive" : "secondary"
                        }
                      >
                        {member.warning_count}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/members/${member.id}`}
                          className="inline-flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <Eye className="size-4" />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => {
                            setEditMember(member);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setWarningMember(member)}
                        >
                          <AlertTriangle className="size-4 text-amber-400" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Showing {filtered.length} of {members.length} members
      </p>

      <MemberFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        member={editMember}
        onSuccess={handleRefresh}
      />

      {warningMember && (
        <WarningDialog
          open={!!warningMember}
          onOpenChange={(open) => !open && setWarningMember(null)}
          memberId={warningMember.id}
          memberName={warningMember.player_name}
          onSuccess={handleRefresh}
        />
      )}
    </div>
  );
}
