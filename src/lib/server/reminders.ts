import "server-only";
import { prisma } from "@/lib/db";
import {
  computeReminders,
  type ReminderItem,
} from "@/lib/calculations/reminders";
import { getSettings } from "./settings";

const VEHICLE_SELECT = {
  id: true,
  name: true,
  currentOdometerKm: true,
  isArchived: true,
  insuranceExpiryDate: true,
  registrationExpiryDate: true,
} as const;

export async function getReminders(): Promise<ReminderItem[]> {
  const [settings, vehicles, schedules] = await Promise.all([
    getSettings(),
    prisma.vehicle.findMany({
      where: { isArchived: false },
      select: VEHICLE_SELECT,
    }),
    prisma.maintenanceSchedule.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        nextDueDate: true,
        nextDueOdometerKm: true,
        isActive: true,
        vehicle: { select: VEHICLE_SELECT },
      },
    }),
  ]);

  return computeReminders({
    schedules,
    vehicles,
    leadDays: settings.reminderLeadDays,
    leadKm: settings.reminderLeadKm,
    distanceUnit: settings.distanceUnit,
  });
}

export async function getReminderCounts() {
  const reminders = await getReminders();
  return {
    reminders,
    overdue: reminders.filter((item) => item.status === "overdue").length,
    soon: reminders.filter((item) => item.status === "soon").length,
    upcoming: reminders.filter((item) => item.status === "upcoming").length,
  };
}
