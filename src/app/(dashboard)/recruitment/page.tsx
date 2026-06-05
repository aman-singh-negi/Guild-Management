import type { Metadata } from "next";
import { getActiveMembership } from "@/lib/permissions";
import { getRecruitmentList } from "@/features/recruitment/actions";
import { RecruitmentTable } from "@/features/recruitment/components/recruitment-table";

export const metadata: Metadata = {
  title: "Recruitment | Guild Commander",
};

export default async function RecruitmentPage() {
  const [applicants, membership] = await Promise.all([
    getRecruitmentList(),
    getActiveMembership(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recruitment</h1>
        <p className="text-muted-foreground">
          Track applicants and manage recruitment status.
        </p>
      </div>
      <RecruitmentTable
        applicants={applicants}
        userRole={membership?.role ?? "member"}
      />
    </div>
  );
}
