import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { DataManagement } from "@/features/settings/components/data-management";
import { getSettings } from "@/lib/server/settings";
import { prisma } from "@/lib/db";
import { listBackups } from "@/features/settings/backup";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [settings, vehicles, backups, demoVehicles, demoExpenses, expenseCount] =
    await Promise.all([
      getSettings(),
      prisma.vehicle.findMany({
        where: { isArchived: false },
        select: { id: true, name: true },
        orderBy: { createdAt: "asc" },
      }),
      Promise.resolve(listBackups()),
      prisma.vehicle.findMany({
        where: { isDemo: true },
        select: { id: true },
      }),
      prisma.expense.count({ where: { vehicle: { isDemo: true } } }),
      prisma.expense.count(),
    ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Settings"
        title="Settings"
        description="Local preferences, formats and data safety. Everything stays on this machine."
      />

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <SettingsForm
            settings={settings}
            vehicles={vehicles}
            financialDataExists={expenseCount > 0}
          />
        </div>

        <div className="space-y-5 xl:col-span-4">
          <SectionCard title="How this app stores data" description="No cloud, no accounts.">
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-soft">
              <li>
                <span className="font-semibold text-ink">SQLite database</span> in the local
                <code className="mx-1 rounded bg-canvas px-1 py-0.5 text-[10px]">data</code>
                folder.
              </li>
              <li>
                <span className="font-semibold text-ink">Receipts and photos</span> are kept
                outside the public folder and served only through validated routes.
              </li>
              <li>
                <span className="font-semibold text-ink">Money</span> is stored as exact
                minor units, so totals never drift from rounding.
              </li>
              <li>
                <span className="font-semibold text-ink">Reminders</span> are derived live —
                no background jobs, no push notifications.
              </li>
              <li>
                <span className="font-semibold text-ink">Server binding</span> is localhost
                only. Nothing is exposed to your network.
              </li>
            </ul>
          </SectionCard>

          <SectionCard title="Data status" description="A quick snapshot.">
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-soft">Active vehicles</dt>
                <dd className="numeric font-semibold text-ink">{vehicles.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-soft">Expenses</dt>
                <dd className="numeric font-semibold text-ink">{expenseCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-soft">Demo vehicles</dt>
                <dd className="numeric font-semibold text-ink">{demoVehicles.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-soft">Local backups</dt>
                <dd className="numeric font-semibold text-ink">{backups.length}</dd>
              </div>
            </dl>
          </SectionCard>
        </div>
      </div>

      <DataManagement
        backups={backups}
        demoVehicleCount={demoVehicles.length}
        demoExpenseCount={demoExpenses}
        dateFormat={settings.dateFormat}
      />
    </div>
  );
}
