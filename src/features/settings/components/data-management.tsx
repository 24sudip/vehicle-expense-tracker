"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArchiveRestore,
  DatabaseBackup,
  Download,
  Loader2,
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  createBackupAction,
  restoreBackupAction,
  clearDemoDataAction,
} from "@/features/settings/actions";
import { formatDateTime } from "@/lib/dates";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DataManagement({
  backups,
  demoVehicleCount,
  demoExpenseCount,
  dateFormat,
}: {
  backups: Array<{ filename: string; sizeBytes: number; modifiedAt: string }>;
  demoVehicleCount: number;
  demoExpenseCount: number;
  dateFormat: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [backupPending, startBackup] = useTransition();
  const [restorePending, startRestore] = useTransition();
  const [clearPending, startClear] = useTransition();
  const [confirmation, setConfirmation] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  function onCreateBackup() {
    startBackup(async () => {
      const result = await createBackupAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Backup created", {
        description: `${result.data.filename} · ${formatBytes(result.data.sizeBytes)}`,
        action: {
          label: "Download",
          onClick: () => {
            const link = document.createElement("a");
            link.href = `/api/backups/${encodeURIComponent(result.data.filename)}`;
            link.download = result.data.filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
          },
        },
      });
      router.refresh();
    });
  }

  function onRestore(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRestoreError(null);
    const form = event.currentTarget;
    const formData = new FormData(form);
    startRestore(async () => {
      const result = await restoreBackupAction(formData);
      if (!result.ok) {
        setRestoreError(result.error);
        return;
      }
      toast.success("Backup restored", {
        description: `Safety backup saved as ${result.data.safetyBackup}.`,
      });
      form.reset();
      setConfirmation("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    });
  }

  function onClearDemo() {
    startClear(async () => {
      const result = await clearDemoDataAction();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Demo data cleared", {
        description: `${result.data.vehicles} vehicles and ${result.data.expenses} expenses removed.`,
      });
      setClearOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <DatabaseBackup className="size-4 text-brand" /> Backup & restore
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-soft">
              A backup is a ZIP containing a consistent database snapshot, your uploads and
              a manifest. Restoring validates the archive, checks database integrity and
              saves a safety backup first.
            </p>
          </div>
          <Button
            type="button"
            onClick={onCreateBackup}
            disabled={backupPending}
            className="gap-1.5 bg-brand text-white hover:bg-brand-deep"
          >
            {backupPending ? <Loader2 className="size-4 animate-spin" /> : <DatabaseBackup className="size-4" />}
            Create backup
          </Button>
        </div>

        {backups.length > 0 ? (
          <ul className="mt-4 divide-y divide-line/70 rounded-xl border border-line">
            {backups.slice(0, 5).map((backup) => (
              <li key={backup.filename} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{backup.filename}</p>
                  <p className="text-[10px] text-slate-soft">
                    {formatDateTime(backup.modifiedAt, `${dateFormat}, HH:mm`)} · {formatBytes(backup.sizeBytes)}
                  </p>
                </div>
                <a
                  href={`/api/backups/${encodeURIComponent(backup.filename)}`}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-medium text-brand hover:bg-mint-50"
                >
                  <Download className="size-3.5" /> Download
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-4 text-center text-xs text-slate-soft">
            No backups yet. Create your first backup before making big changes.
          </p>
        )}

        <form onSubmit={onRestore} className="mt-5 space-y-3 rounded-xl bg-canvas p-4">
          <div>
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <ArchiveRestore className="size-3.5 text-brand" /> Restore from backup
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-soft">
              This replaces all current data and uploads. The app creates a safety backup
              automatically, but the restore itself is not reversible without it.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
                Backup file
              </span>
              <input
                ref={fileRef}
                type="file"
                name="backup"
                accept="application/zip,.zip"
                required
                className="block w-full rounded-lg border border-line bg-white px-2 py-1.5 text-xs text-slate-soft file:mr-2 file:rounded-md file:border-0 file:bg-mint-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-brand"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
                Type RESTORE to confirm
              </span>
              <Input
                name="confirmation"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                placeholder="RESTORE"
                className="h-9 bg-white"
                autoComplete="off"
              />
            </label>
          </div>
          {restoreError ? (
            <p className="rounded-lg bg-[#FDE8E8] px-3 py-2 text-xs text-[#B23A3A]" role="alert">
              {restoreError}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-[11px] text-slate-soft">
              <ShieldAlert className="size-3.5" />
              Only restore backups created by this app.
            </p>
            <Button
              type="submit"
              variant="outline"
              disabled={restorePending || confirmation !== "RESTORE"}
              className="gap-1.5 bg-white"
            >
              {restorePending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {restorePending ? "Restoring…" : "Restore backup"}
            </Button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Trash2 className="size-4 text-brand" /> Demo data
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-soft">
              Demo vehicles are clearly marked. Clearing them permanently deletes only those
              demo vehicles, their expenses, fuel fills, services and uploads. Your real
              records are never touched.
            </p>
            <p className="mt-1 text-[11px] text-slate-soft">
              {demoVehicleCount > 0
                ? `${demoVehicleCount} demo vehicle${demoVehicleCount === 1 ? "" : "s"} and ${demoExpenseCount} demo expense${demoExpenseCount === 1 ? "" : "s"} are currently loaded.`
                : "No demo data is loaded."}
            </p>
          </div>

          <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={demoVehicleCount === 0}
                className="gap-1.5 border-[#F6C7C7] bg-white text-[#B23A3A] hover:bg-[#FDE8E8]"
              >
                <Trash2 className="size-4" /> Clear demo data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete all demo data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes {demoVehicleCount} demo vehicle
                  {demoVehicleCount === 1 ? "" : "s"} and every expense attached to them.
                  Real vehicles and expenses are not affected. This cannot be undone, so
                  create a backup first if you are unsure.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={clearPending}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(event) => {
                    event.preventDefault();
                    onClearDemo();
                  }}
                  disabled={clearPending}
                  className="bg-[#B23A3A] text-white hover:bg-[#8f2f2f]"
                >
                  {clearPending ? <Loader2 className="size-4 animate-spin" /> : null}
                  Delete demo data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
    </div>
  );
}
