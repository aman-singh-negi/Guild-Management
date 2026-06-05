import type { Metadata } from "next";
import { UploadCenter } from "@/features/uploads/components/upload-center";
import { getRecentUploads } from "@/features/uploads/actions";
import { UPLOAD_TYPE_LABELS } from "@/features/uploads/types";
import { getActiveMembership } from "@/lib/permissions";
import { canManageGuild } from "@/lib/roles";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/layout/empty-state";
import { FileSpreadsheet } from "lucide-react";

export const metadata: Metadata = {
  title: "Upload Center | Guild Commander",
};

export default async function UploadsPage() {
  const membership = await getActiveMembership();
  const recentUploads = await getRecentUploads();
  const canUpload = membership ? canManageGuild(membership.role) : false;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Upload Center</h1>
        <p className="text-muted-foreground">
          Import weekly Excel reports for stats, hunts, and events.
        </p>
      </div>

      <UploadCenter canUpload={canUpload} />

      <Card className="border-amber-500/10 bg-card/60">
        <CardHeader>
          <CardTitle className="text-base">Recent Uploads</CardTitle>
        </CardHeader>
        <CardContent>
          {recentUploads.length > 0 ? (
            <div className="space-y-2">
              {recentUploads.map((upload) => (
                <div
                  key={upload.id}
                  className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="size-4 text-amber-400" />
                    <span>{upload.file_name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span>
                      {UPLOAD_TYPE_LABELS[
                        upload.file_type as keyof typeof UPLOAD_TYPE_LABELS
                      ] ?? upload.file_type}
                    </span>
                    <span>
                      {new Date(upload.uploaded_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileSpreadsheet}
              title="No uploads yet"
              description="Your import history will appear here after your first upload."
              className="py-8"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
