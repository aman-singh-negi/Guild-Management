"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import {
  createApplicant,
  deleteApplicant,
  updateApplicantStatus,
} from "@/features/recruitment/actions";
import type { Recruitment } from "@/types/database";
import type { GuildRole } from "@/types/database";
import { canManageGuild } from "@/lib/roles";
import { formatNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Textarea } from "@/components/ui/textarea";

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  pending: "secondary",
  accepted: "default",
  rejected: "destructive",
};

interface RecruitmentTableProps {
  applicants: Recruitment[];
  userRole: GuildRole;
}

export function RecruitmentTable({
  applicants,
  userRole,
}: RecruitmentTableProps) {
  const canManage = canManageGuild(userRole);
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleCreate = (formData: FormData) => {
    startTransition(async () => {
      const result = await createApplicant(formData);
      if (result.error) toast.error(result.error);
      else {
        toast.success("Applicant added");
        setOpen(false);
      }
    });
  };

  const handleStatus = (id: string, status: "pending" | "accepted" | "rejected") => {
    startTransition(async () => {
      const result = await updateApplicantStatus(id, status);
      if (result.error) toast.error(result.error);
      else toast.success("Status updated");
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const result = await deleteApplicant(id);
      if (result.error) toast.error(result.error);
      else toast.success("Applicant removed");
    });
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger className="inline-flex">
            <Button>
              <Plus className="size-4" />
              Add Applicant
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Applicant</DialogTitle>
            </DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="applicant_name">Name</Label>
                <Input id="applicant_name" name="applicant_name" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="might">Might</Label>
                  <Input id="might" name="might" type="number" min={0} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kills">Kills</Label>
                  <Input id="kills" name="kills" type="number" min={0} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
              <input type="hidden" name="status" value="pending" />
              <Button type="submit" disabled={isPending} className="w-full">
                Add Applicant
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      <div className="rounded-lg border border-amber-500/10 bg-card/60">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Applicant</TableHead>
              <TableHead>Might</TableHead>
              <TableHead>Kills</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Notes</TableHead>
              {canManage && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {applicants.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  <UserPlus className="mx-auto mb-2 size-8 opacity-50" />
                  No applicants yet
                </TableCell>
              </TableRow>
            ) : (
              applicants.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.applicant_name}</TableCell>
                  <TableCell>{formatNumber(a.might)}</TableCell>
                  <TableCell>{formatNumber(a.kills)}</TableCell>
                  <TableCell>
                    {canManage ? (
                      <Select
                        value={a.status}
                        onValueChange={(v) =>
                          v && handleStatus(a.id, v as "pending" | "accepted" | "rejected")
                        }
                      >
                        <SelectTrigger className="h-8 w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant={STATUS_VARIANT[a.status]}>{a.status}</Badge>
                    )}
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-muted-foreground">
                    {a.notes ?? "—"}
                  </TableCell>
                  {canManage && userRole === "guild_leader" && (
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(a.id)}
                        disabled={isPending}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
