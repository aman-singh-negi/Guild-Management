"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { importUpload, previewUpload } from "@/features/uploads/actions";
import {
  UPLOAD_TYPE_DESCRIPTIONS,
  UPLOAD_TYPE_LABELS,
  type ParsePreview,
  type UploadType,
} from "@/features/uploads/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { cn } from "@/lib/utils";

const UPLOAD_TYPES: UploadType[] = [
  "weekly_stats",
  "monster_hunts",
  "guild_fest",
  "dragon_arena",
  "kvk",
];

function getMonday(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0];
}

interface UploadCenterProps {
  canUpload: boolean;
}

export function UploadCenter({ canUpload }: UploadCenterProps) {
  const router = useRouter();
  const [uploadType, setUploadType] = useState<UploadType>("weekly_stats");
  const [weekStart, setWeekStart] = useState(getMonday(new Date()));
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<ParsePreview | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runPreview = useCallback(
    (f: File, type: UploadType, week: string) => {
      const formData = new FormData();
      formData.set("uploadType", type);
      formData.set("weekStart", week);
      formData.set("file", f);

      setStatus("Parsing Excel file…");

      startTransition(async () => {
        const result = await previewUpload(formData);
        if (result.error) {
          toast.error(result.error);
          setStatus(null);
          setPreview(null);
          return;
        }

        const p = result.preview ?? null;
        setPreview(p);

        if (p?.globalErrors.length) {
          toast.error(p.globalErrors[0]);
          setStatus("Could not parse file — check column headers.");
        } else if (p) {
          setStatus(
            `Found ${p.rows.length} rows · ${p.validCount} ready to import`
          );
          if (p.validCount === 0) {
            toast.warning(
              "No valid rows found. Check the preview for errors below."
            );
          } else {
            toast.success(`Ready to import ${p.validCount} rows`);
          }
        }
      });
    },
    []
  );

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) return;
      const ext = f.name.split(".").pop()?.toLowerCase();
      if (ext !== "xlsx" && ext !== "xls") {
        toast.error("Only .xlsx and .xls files are supported");
        return;
      }
      setFile(f);
      setPreview(null);
      runPreview(f, uploadType, weekStart);
    },
    [runPreview, uploadType, weekStart]
  );

  const handleUploadTypeChange = (value: UploadType) => {
    setUploadType(value);
    if (file) runPreview(file, value, weekStart);
  };

  const handleWeekStartChange = (value: string) => {
    setWeekStart(value);
    if (file) runPreview(file, uploadType, value);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleImport = () => {
    if (!preview) {
      toast.error("Select a file first");
      return;
    }

    const validRows = preview.rows.filter(
      (r) => r.errors.length === 0 && !r.isDuplicate
    );

    if (validRows.length === 0) {
      toast.error("No valid rows to import — fix errors in the preview");
      return;
    }

    setStatus("Importing data…");

    startTransition(async () => {
      const result = await importUpload({
        uploadType: preview.uploadType,
        weekStart: preview.weekStart,
        fileName: preview.fileName,
        rows: validRows.map((r) => ({
          playerName: r.playerName,
          values: r.values,
        })),
      });

      if (result.error) {
        toast.error(result.error);
        setStatus("Import failed");
        return;
      }

      let message =
        `Imported ${result.imported} records` +
        (result.membersCreated
          ? ` · ${result.membersCreated} new members created`
          : "") +
        (result.skipped ? ` · ${result.skipped} skipped` : "");

      if (result.discordPosted) {
        message += " · Posted to Discord";
      } else if (result.discordError) {
        toast.warning(`Import saved, but Discord post failed: ${result.discordError}`);
      }

      toast.success(message);

      setFile(null);
      setPreview(null);
      setStatus(null);
      router.refresh();
    });
  };

  if (!canUpload) {
    return (
      <Card className="border-amber-500/10">
        <CardContent className="py-12 text-center text-muted-foreground">
          Only guild leaders and officers can upload reports.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Report Type</Label>
          <Select
            value={uploadType}
            onValueChange={(v) => handleUploadTypeChange(v as UploadType)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UPLOAD_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {UPLOAD_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {UPLOAD_TYPE_DESCRIPTIONS[uploadType]}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="weekStart">Week Starting</Label>
          <Input
            id="weekStart"
            type="date"
            value={weekStart}
            onChange={(e) => handleWeekStartChange(e.target.value)}
          />
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-12 transition-colors",
          dragOver
            ? "border-amber-400 bg-amber-500/5"
            : "border-amber-500/20 bg-card/30"
        )}
      >
        <FileSpreadsheet className="mb-4 size-10 text-amber-400/60" />
        <p className="mb-2 text-sm font-medium">
          Drag & drop your Excel file here
        </p>
        <p className="mb-4 text-xs text-muted-foreground">
          File will be parsed automatically · supports .xlsx and .xls
        </p>
        <label className="cursor-pointer">
          <input
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <span className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-2.5 text-sm font-medium transition-colors hover:bg-muted">
            Browse Files
          </span>
        </label>
        {file && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
            <FileSpreadsheet className="size-4 text-amber-400" />
            {file.name}
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview(null);
                setStatus(null);
              }}
              className="ml-2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        )}
      </div>

      {status && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-amber-200">
          {isPending && <Loader2 className="size-4 animate-spin" />}
          {status}
        </div>
      )}

      {preview && preview.validCount > 0 && (
        <Button
          onClick={handleImport}
          disabled={isPending}
          size="lg"
          className="w-full gap-2"
        >
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Importing…
            </>
          ) : (
            <>
              <Upload className="size-4" />
              Import {preview.validCount} Rows to Guild
            </>
          )}
        </Button>
      )}

      {preview && (
        <Card className="border-amber-500/10">
          <CardHeader>
            <CardTitle className="text-base">Import Preview</CardTitle>
            <CardDescription>
              {preview.fileName} · Week of {preview.weekStart}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {preview.globalErrors.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div>
                  {preview.globalErrors.map((err, i) => (
                    <p key={i}>{err}</p>
                  ))}
                  <p className="mt-2 text-xs">
                    Expected columns for weekly stats: Player Name, Might,
                    Kills
                  </p>
                </div>
              </div>
            )}

            {preview.rows.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="default">{preview.validCount} valid</Badge>
                  {preview.errorCount > 0 && (
                    <Badge variant="destructive">
                      {preview.errorCount} errors
                    </Badge>
                  )}
                  {preview.duplicateCount > 0 && (
                    <Badge variant="secondary">
                      {preview.duplicateCount} duplicates
                    </Badge>
                  )}
                  {preview.newMemberCount > 0 && (
                    <Badge className="bg-amber-500/20 text-amber-300">
                      {preview.newMemberCount} new members
                    </Badge>
                  )}
                </div>

                <div className="max-h-96 overflow-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Data</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.rows.slice(0, 50).map((row) => (
                        <TableRow
                          key={row.rowNumber}
                          className={cn(
                            row.errors.length > 0 && "bg-destructive/5",
                            row.isDuplicate && "bg-muted/30"
                          )}
                        >
                          <TableCell>{row.rowNumber}</TableCell>
                          <TableCell className="font-medium">
                            {row.playerName || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {Object.entries(row.values)
                              .map(([k, v]) => `${k}: ${v}`)
                              .join(", ")}
                          </TableCell>
                          <TableCell>
                            {row.errors.length > 0 ? (
                              <span className="text-xs text-destructive">
                                {row.errors.join("; ")}
                              </span>
                            ) : row.isDuplicate ? (
                              <span className="text-xs text-muted-foreground">
                                Duplicate
                              </span>
                            ) : (
                              <CheckCircle2 className="size-4 text-emerald-400" />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {preview.rows.length > 50 && (
                  <p className="text-xs text-muted-foreground">
                    Showing first 50 of {preview.rows.length} rows
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
