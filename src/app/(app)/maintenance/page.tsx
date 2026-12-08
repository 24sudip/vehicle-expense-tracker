import Link from "next/link";
import {
  CalendarClock,
  Plus,
  Settings2,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly, PERIOD_PRESETS } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import { MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import {
  getMaintenanceOverview,
  getSchedulesList,
} from "@/features/maintenance/queries";

export const metadata = { title: "Maintenance" };

export default async function MaintenancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const vehicleId = typeof params.vehicleId === "string" ? params.vehicleId : undefined;
  const range = typeof params.range === "string" ? params.range : "ALL_TIME";

  const [overview, vehicles, scheduleData] = await Promise.all([
    getMaintenanceOverview({ vehicleId, range }),
    getActiveVehicleOptions(),
    getSchedulesList({ vehicleId }),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title="Maintenance"
        description="Service visits, repairs and part replacements. Linked schedules advance automatically when you record a service."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/maintenance/schedules">
                <Settings2 className="size-4" /> Schedules
              </Link>
            </Button>
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/maintenance/new">
                <Plus className="size-4" /> Log maintenance
              </Link>
            </Button>
          </div>
        }
      />

      <form
        method="get"
        className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-line sm:flex-row sm:items-end"
      >
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Vehicle
          </span>
          <select
            name="vehicleId"
            defaultValue={vehicleId ?? ""}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-ink sm:w-52"
          >
            <option value="">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Period
          </span>
          <select
            name="range"
            defaultValue={range}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-ink sm:w-44"
          >
            <option value="ALL_TIME">All time</option>
            {PERIOD_PRESETS.filter((preset) => preset.value !== "ALL_TIME").map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" className="h-9 bg-brand text-white hover:bg-brand-deep">
          Apply
        </Button>
        {vehicleId || range !== "ALL_TIME" ? (
          <Link href="/maintenance" className="text-xs text-slate-soft underline-offset-2 hover:underline">
            Clear
          </Link>
        ) : null}
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-mint-100 p-4 ring-1 ring-mint-200/60">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            Maintenance spend
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {formatMoney(BigInt(overview.totalMinor), overview.currency, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-brand/70">{overview.rangeLabel}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Visits
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">{overview.count}</p>
          <p className="mt-0.5 text-[11px] text-slate-soft">Recorded services in range</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Average visit
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {overview.count > 0
              ? formatMoney(BigInt(overview.averageMinor), overview.currency, { compact: true })
              : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-soft">Cost per service record</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Service history"
          description="Each record is a single linked expense."
        >
          {overview.rows.length === 0 ? (
            <EmptyState
              icon={<Wrench className="size-5" />}
              title="No maintenance records yet"
              description="Log a service or repair to keep the vehicle's history complete."
              action={
                <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
                  <Link href="/maintenance/new">
                    <Plus className="size-4" /> Log maintenance
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] uppercase tracking-wide text-slate-soft">
                    <th className="pb-2 pr-3 font-semibold">Date</th>
                    <th className="pb-2 pr-3 font-semibold">Service</th>
                    <th className="pb-2 pr-3 font-semibold">Vehicle</th>
                    <th className="pb-2 pr-3 text-right font-semibold">Odometer</th>
                    <th className="pb-2 text-right font-semibold">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {overview.rows.map((row) => (
                    <tr key={row.expenseId} className="group hover:bg-mint-50/50">
                      <td className="whitespace-nowrap py-2.5 pr-3 text-xs text-slate-soft">
                        {formatDateOnly(row.occurredOn)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Link href={`/expenses/${row.expenseId}`} className="min-w-0">
                          <span className="block truncate font-medium text-ink group-hover:text-brand">
                            {MAINTENANCE_TYPE_LABELS[row.serviceType] ?? row.serviceType}
                          </span>
                          <span className="block truncate text-[11px] text-slate-soft">
                            {row.partsReplaced || row.description || row.technician || "—"}
                            {row.scheduleName ? ` · ${row.scheduleName}` : ""}
                          </span>
                        </Link>
                      </td>
                      <td className="max-w-[140px] truncate py-2.5 pr-3 text-xs text-slate-soft">
                        {row.vehicleName}
                      </td>
                      <td className="numeric whitespace-nowrap py-2.5 pr-3 text-right text-xs text-slate-soft">
                        {row.odometerKm !== null
                          ? formatOdometer(row.odometerKm, overview.distanceUnit)
                          : "—"}
                      </td>
                      <td className="numeric py-2.5 text-right font-semibold text-ink">
                        {formatMoney(BigInt(row.amountMinor), row.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="space-y-5 xl:col-span-4">
          <SectionCard title="Spend by service type" description="Where maintenance money goes.">
            {overview.byType.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-6 text-center text-xs text-slate-soft">
                No service spend in this period.
              </p>
            ) : (
              <ul className="space-y-2">
                {overview.byType.slice(0, 6).map((item) => {
                  const total = Number(overview.totalMinor) || 1;
                  const percent = Math.round((Number(item.amountMinor) / total) * 100);
                  return (
                    <li key={item.serviceType} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-soft">
                          {MAINTENANCE_TYPE_LABELS[item.serviceType] ?? item.serviceType}
                        </span>
                        <span className="numeric shrink-0 font-medium text-ink">
                          {formatMoney(BigInt(item.amountMinor), overview.currency, {
                            compact: true,
                          })}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                        <div
                          className="h-full rounded-full bg-brand/70"
                          style={{ width: `${Math.max(percent, 3)}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Schedules"
            description="Derived reminders from time and distance intervals."
            action={
              <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-brand hover:bg-mint-50">
                <Link href="/maintenance/schedules">Manage</Link>
              </Button>
            }
          >
            {scheduleData.schedules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-canvas/60 p-4 text-center">
                <CalendarClock className="mx-auto size-5 text-slate-soft" />
                <p className="mt-2 text-xs text-slate-soft">
                  No schedules yet. Add one to get reminders.
                </p>
                <Button asChild size="sm" className="mt-3 bg-brand text-white hover:bg-brand-deep">
                  <Link href="/maintenance/schedules/new">Add schedule</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-2">
                {scheduleData.schedules.slice(0, 6).map((schedule) => (
                  <li
                    key={schedule.id}
                    className="flex items-start justify-between gap-2 rounded-xl px-2 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-ink">{schedule.name}</p>
                      <p className="truncate text-[10px] text-slate-soft">
                        {schedule.vehicleName} · {schedule.detail}
                      </p>
                    </div>
                    {schedule.isActive ? (
                      <StatusBadge
                        tone={
                          schedule.status === "overdue"
                            ? "overdue"
                            : schedule.status === "soon"
                              ? "soon"
                              : "upcoming"
                        }
                      >
                        {schedule.status === "overdue"
                          ? "Overdue"
                          : schedule.status === "soon"
                            ? "Due soon"
                            : "Upcoming"}
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="archived">Paused</StatusBadge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
