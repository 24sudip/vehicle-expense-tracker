import Link from "next/link";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Fuel,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatOdometer } from "@/lib/units";
import { getReminderCounts } from "@/lib/server/reminders";
import { getSettings } from "@/lib/server/settings";
import type { ReminderItem } from "@/lib/calculations/reminders";

export const metadata = { title: "Reminders" };

const SOURCE_ICON = {
  maintenance: Wrench,
  insurance: ShieldCheck,
  registration: CalendarClock,
} as const;

function ReminderCard({
  reminder,
  distanceUnit,
}: {
  reminder: ReminderItem;
  distanceUnit: "KM" | "MI";
}) {
  const Icon = SOURCE_ICON[reminder.source] ?? BellRing;
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line sm:flex-row sm:items-center">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
          reminder.status === "overdue"
            ? "bg-[#FDE8E8] text-[#B23A3A]"
            : reminder.status === "soon"
              ? "bg-[#FDF3E7] text-[#9A5B13]"
              : "bg-mint-100 text-brand"
        }`}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-ink">{reminder.title}</p>
          <StatusBadge
            tone={
              reminder.status === "overdue"
                ? "overdue"
                : reminder.status === "soon"
                  ? "soon"
                  : "upcoming"
            }
          >
            {reminder.status === "overdue"
              ? "Overdue"
              : reminder.status === "soon"
                ? "Due soon"
                : "Upcoming"}
          </StatusBadge>
        </div>
        <p className="mt-0.5 text-xs text-slate-soft">
          {reminder.vehicleName} · {reminder.detail}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-soft">
          Current odometer: {formatOdometer(reminder.currentOdometerKm, distanceUnit)}
          {reminder.dueOdometerKm !== null
            ? ` · Due at ${formatOdometer(reminder.dueOdometerKm, distanceUnit)}`
            : ""}
        </p>
      </div>
      <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 bg-white">
        <Link href={reminder.href}>
          {reminder.source === "maintenance" ? (
            <>
              <Wrench className="size-3.5" /> Log service
            </>
          ) : reminder.source === "insurance" ? (
            <>
              <ShieldCheck className="size-3.5" /> Update insurance
            </>
          ) : (
            <>
              <CalendarClock className="size-3.5" /> Update registration
            </>
          )}
        </Link>
      </Button>
    </li>
  );
}

export default async function RemindersPage() {
  const [{ reminders, overdue, soon, upcoming }, settings] = await Promise.all([
    getReminderCounts(),
    getSettings(),
  ]);

  const sections = [
    {
      key: "overdue" as const,
      title: "Overdue",
      description: "These have passed their due date or distance and need attention.",
      items: reminders.filter((item) => item.status === "overdue"),
    },
    {
      key: "soon" as const,
      title: "Due soon",
      description: `Within ${settings.reminderLeadDays} days or ${settings.reminderLeadKm.toLocaleString("en-US")} km.`,
      items: reminders.filter((item) => item.status === "soon"),
    },
    {
      key: "upcoming" as const,
      title: "Upcoming",
      description: "Scheduled further out. No action needed yet.",
      items: reminders.filter((item) => item.status === "upcoming"),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Reminders"
        title="Reminders"
        description="Derived from your service schedules, insurance and registration dates. Nothing is sent externally — these stay inside the app."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/maintenance/schedules">Manage schedules</Link>
            </Button>
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/maintenance/new">
                <Wrench className="size-4" /> Log a service
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#FDE8E8] p-4 ring-1 ring-[#F6C7C7]">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#B23A3A]/80">
            Overdue
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-[#B23A3A]">{overdue}</p>
        </div>
        <div className="rounded-2xl bg-[#FDF3E7] p-4 ring-1 ring-[#F8D9B7]">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#9A5B13]/80">
            Due soon
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-[#9A5B13]">{soon}</p>
        </div>
        <div className="rounded-2xl bg-mint-100 p-4 ring-1 ring-mint-200/60">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            Upcoming
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-brand">{upcoming}</p>
        </div>
      </div>

      {reminders.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="size-5" />}
          title="Nothing needs attention"
          description={`Reminders appear when a schedule or expiry date falls within ${settings.reminderLeadDays} days or ${settings.reminderLeadKm.toLocaleString("en-US")} km.`}
          action={
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/maintenance/schedules/new">Add a schedule</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {sections
            .filter((section) => section.items.length > 0)
            .map((section) => (
              <SectionCard
                key={section.key}
                title={`${section.title} (${section.items.length})`}
                description={section.description}
              >
                <ul className="space-y-2">
                  {section.items.map((reminder) => (
                    <ReminderCard
                      key={reminder.id}
                      reminder={reminder}
                      distanceUnit={settings.distanceUnit}
                    />
                  ))}
                </ul>
              </SectionCard>
            ))}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-2xl bg-white p-4 text-xs leading-relaxed text-slate-soft ring-1 ring-line">
        <Fuel className="mt-0.5 size-4 shrink-0 text-brand" />
        <p>
          Reminders are calculated live from saved records. They are not stored
          separately, so updating a schedule, odometer, insurance date or registration
          date immediately updates this list. Last refreshed {formatDateOnly(new Date())}.
        </p>
      </div>
    </div>
  );
}
