import { addDays, differenceInCalendarDays, format, isValid } from "date-fns";
import { getPreferredDateFormat, todayDateOnly } from "@/lib/dates";
import { formatOdometer } from "@/lib/units";

export type ReminderStatus = "overdue" | "soon" | "upcoming";

export type ReminderSource = "maintenance" | "insurance" | "registration";

export type ReminderVehicle = {
  id: string;
  name: string;
  currentOdometerKm: number;
  isArchived: boolean;
  insuranceExpiryDate: Date | null;
  registrationExpiryDate: Date | null;
};

export type ReminderItem = {
  id: string;
  title: string;
  vehicleId: string;
  vehicleName: string;
  status: ReminderStatus;
  source: ReminderSource;
  detail: string;
  dueDate: Date | null;
  dueOdometerKm: number | null;
  currentOdometerKm: number;
  href: string;
};

export type ScheduleInput = {
  id: string;
  name: string;
  nextDueDate: Date | null;
  nextDueOdometerKm: number | null;
  isActive: boolean;
  vehicle: ReminderVehicle;
};

function statusFor(
  dueDate: Date | null,
  dueOdometerKm: number | null,
  currentOdometerKm: number,
  leadDays: number,
  leadKm: number,
  today: Date,
): ReminderStatus {
  if (dueDate && dueDate < today) return "overdue";
  if (dueOdometerKm !== null && dueOdometerKm <= currentOdometerKm) {
    return "overdue";
  }
  if (dueDate && dueDate <= addDays(today, leadDays)) return "soon";
  if (dueOdometerKm !== null && dueOdometerKm - currentOdometerKm <= leadKm) {
    return "soon";
  }
  return "upcoming";
}

function statusForDate(
  dueDate: Date | null,
  leadDays: number,
  today: Date,
): ReminderStatus {
  if (!dueDate) return "upcoming";
  if (dueDate < today) return "overdue";
  if (dueDate <= addDays(today, leadDays)) return "soon";
  return "upcoming";
}

function dateDetail(
  date: Date | null,
  odometer: number | null,
  distanceUnit: "KM" | "MI",
) {
  const parts: string[] = [];
  if (date && isValid(date)) parts.push(format(date, getPreferredDateFormat()));
  if (odometer !== null) {
    parts.push(formatOdometer(odometer, distanceUnit));
  }
  return parts.length > 0 ? `Due ${parts.join(" / ")}` : "No due trigger set";
}

const ORDER: Record<ReminderStatus, number> = {
  overdue: 0,
  soon: 1,
  upcoming: 2,
};

export function computeReminders({
  schedules,
  vehicles,
  leadDays,
  leadKm,
  distanceUnit = "KM",
  today = todayDateOnly(),
}: {
  schedules: ScheduleInput[];
  vehicles: ReminderVehicle[];
  leadDays: number;
  leadKm: number;
  distanceUnit?: "KM" | "MI";
  today?: Date;
}): ReminderItem[] {
  const items: ReminderItem[] = [];

  for (const schedule of schedules) {
    if (schedule.vehicle.isArchived) continue;
    if (!schedule.isActive) continue;
    if (!schedule.nextDueDate && schedule.nextDueOdometerKm === null) continue;

    items.push({
      id: `schedule-${schedule.id}`,
      title: schedule.name,
      vehicleId: schedule.vehicle.id,
      vehicleName: schedule.vehicle.name,
      status: statusFor(
        schedule.nextDueDate,
        schedule.nextDueOdometerKm,
        schedule.vehicle.currentOdometerKm,
        leadDays,
        leadKm,
        today,
      ),
      source: "maintenance",
      detail: dateDetail(schedule.nextDueDate, schedule.nextDueOdometerKm, distanceUnit),
      dueDate: schedule.nextDueDate,
      dueOdometerKm: schedule.nextDueOdometerKm,
      currentOdometerKm: schedule.vehicle.currentOdometerKm,
      href: `/maintenance/new?scheduleId=${schedule.id}`,
    });
  }

  for (const vehicle of vehicles) {
    if (vehicle.isArchived) continue;
    const expirySources: Array<{
      title: string;
      date: Date | null;
      source: ReminderSource;
    }> = [
      {
        title: "Insurance renewal",
        date: vehicle.insuranceExpiryDate,
        source: "insurance",
      },
      {
        title: "Registration renewal",
        date: vehicle.registrationExpiryDate,
        source: "registration",
      },
    ];

    for (const expiry of expirySources) {
      if (!expiry.date) continue;
      const days = differenceInCalendarDays(expiry.date, today);
      items.push({
        id: `${expiry.source}-${vehicle.id}`,
        title: expiry.title,
        vehicleId: vehicle.id,
        vehicleName: vehicle.name,
        status: statusForDate(expiry.date, leadDays, today),
        source: expiry.source,
        detail:
          days < 0
            ? `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
            : days === 0
              ? "Expires today"
              : `Expires ${format(expiry.date, getPreferredDateFormat())}`,
        dueDate: expiry.date,
        dueOdometerKm: null,
        currentOdometerKm: vehicle.currentOdometerKm,
        href: `/vehicles/${vehicle.id}/edit`,
      });
    }
  }

  return items.sort((a, b) => {
    if (ORDER[a.status] !== ORDER[b.status]) {
      return ORDER[a.status] - ORDER[b.status];
    }
    const aDate = a.dueDate ? a.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
    const bDate = b.dueDate ? b.dueDate.getTime() : Number.MAX_SAFE_INTEGER;
    return aDate - bDate;
  });
}
