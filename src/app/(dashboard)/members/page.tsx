import type { Metadata } from "next";
import { getMembers } from "@/features/members/actions";
import { MembersTable } from "@/features/members/components/members-table";
import { getActiveMembership } from "@/lib/permissions";

export const metadata: Metadata = {
  title: "Members | Guild Commander",
};

export default async function MembersPage() {
  const membership = await getActiveMembership();
  const members = await getMembers();

  if (!membership) {
    return (
      <p className="text-muted-foreground">No active guild selected.</p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Members</h1>
        <p className="text-muted-foreground">
          Manage guild members, ranks, and status for{" "}
          <span className="font-semibold text-amber-400">
            [{membership.guild.tag}]
          </span>
        </p>
      </div>
      <MembersTable members={members} userRole={membership.role} />
    </div>
  );
}
