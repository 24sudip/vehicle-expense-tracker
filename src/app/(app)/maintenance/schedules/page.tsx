import Link from "next/link";
import { ArrowLeft, CalendarClock, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatOdometer } from "@/lib/units";
import { MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import { getSettings } from "@/lib/server/settings";
import { getSchedulesList } from "@/features/maintenance/queries";
import { ScheduleToggle } from "@/features/maintenance/components/schedule-toggle";

export const metadata = { title: "Maintenance Schedules" };

export default async function SchedulesPage() {
  const [{ schedules }, settings] = await Promise.all([
    getSchedulesList({}),
    getSettings(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title="Service schedules"
        description="Set time and distance intervals. Reminders are derived here and shown across the app."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/maintenance">
                <ArrowLeft className="size-4" /> Maintenance
              </Link>
            </Button>
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/maintenance/schedules/new">
                <Plus className="size-4" /> Add schedule
              </Link>
            </Button>
          </div>
        }
      />

      {schedules.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="size-5" />}
          title="No schedules yet"
          description="Create a schedule for recurring services like oil changes, tire rotation or inspections."
          action={
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/maintenance/schedules/new">
                <Plus className="size-4" /> Add schedule
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[10px] uppercase tracking-wide text-slate-soft">
                  <th className="px-4 py-2.5 font-semibold">Schedule</th>
                  <th className="px-4 py-2.5 font-semibold">Vehicle</th>
                  <th className="px-4 py-2.5 font-semibold">Interval</th>
                  <th className="px-4 py-2.5 font-semibold">Next due</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {schedules.map((schedule) => (
                  <tr key={schedule.id} className="hover:bg-mint-50/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{schedule.name}</p>
                      <p className="text-[11px] text-slate-soft">
                        {MAINTENANCE_TYPE_LABELS[schedule.serviceType] ?? schedule.serviceType}
                      </p>
                    </td>
                    <td className="max-w-[140px] truncate px-4 py-3 text-xs text-slate-soft">
                      {schedule.vehicleName}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-soft">
                      {[
                        schedule.intervalKm
                          ? `${formatOdometer(schedule.intervalKm, settings.distanceUnit)}`
                          : null,
                        schedule.intervalMonths ? `${schedule.intervalMonths} mo` : null,
                      ]
                        .filter(Boolean)
                        .join(" / ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-soft">
                      {schedule.nextDueDate
                        ? formatDateOnly(schedule.nextDueDate)
                        : schedule.nextDueOdometerKm
                          ? formatOdometer(schedule.nextDueOdometerKm, settings.distanceUnit)
                          : "—"}
                      {schedule.nextDueDate && schedule.nextDueOdometerKm ? (
                        <span className="block text-[10px] text-slate-soft">
                          or{" "}
                          {formatOdometer(schedule.nextDueOdometerKm, settings.distanceUnit)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ScheduleToggle scheduleId={schedule.id} isActive={schedule.isActive} />
                        <Button
                          asChild
                          variant="ghost"
                          size="icon"
                          className="size-7 text-slate-soft hover:bg-mint-50 hover:text-brand"
                        >
                          <Link
                            href={`/maintenance/schedules/${schedule.id}/edit`}
                            aria-label={`Edit ${schedule.name}`}
                          >
                            <Pencil className="size-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
