import "server-only";
import { prisma } from "@/lib/db";
import type { PeriodPreset } from "@/lib/dates";
import { getPeriodRange } from "@/lib/dates";
import { computeReminders } from "@/lib/calculations/reminders";
import { getSettings } from "@/lib/server/settings";

export type MaintenanceRow = {
  expenseId: string;
  maintenanceRecordId: string;
  vehicleId: string;
  vehicleName: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  serviceType: string;
  technician: string | null;
  partsReplaced: string | null;
  description: string | null;
  odometerKm: number | null;
  vendor: string | null;
  scheduleName: string | null;
  nextServiceDate: string | null;
  nextServiceOdometerKm: number | null;
};

export type MaintenanceOverview = {
  rows: MaintenanceRow[];
  totalMinor: string;
  count: number;
  averageMinor: string;
  byType: Array<{ serviceType: string; count: number; amountMinor: string }>;
  currency: string;
  distanceUnit: "KM" | "MI";
  rangeLabel: string;
};

export async function getMaintenanceOverview({
  vehicleId,
  range = "ALL_TIME",
  from,
  to,
}: {
  vehicleId?: string;
  range?: string;
  from?: string;
  to?: string;
}): Promise<MaintenanceOverview> {
  const preset = (
    [
      "THIS_MONTH",
      "LAST_MONTH",
      "LAST_3_MONTHS",
      "LAST_6_MONTHS",
      "THIS_YEAR",
      "LAST_YEAR",
      "ALL_TIME",
      "CUSTOM",
    ].includes(range)
      ? range
      : "ALL_TIME"
  ) as PeriodPreset;
  const period = getPeriodRange(preset, undefined, from, to);
  const settings = await getSettings();

  const records = await prisma.expense.findMany({
    where: {
      maintenanceRecord: { isNot: null },
      occurredOn: { gte: period.from, lte: period.to },
      vehicle: { isArchived: false, ...(vehicleId ? { id: vehicleId } : {}) },
    },
    select: {
      id: true,
      vehicleId: true,
      occurredOn: true,
      amountMinor: true,
      currency: true,
      odometerKm: true,
      vendor: true,
      description: true,
      vehicle: { select: { name: true } },
      maintenanceRecord: {
        select: {
          id: true,
          serviceType: true,
          technician: true,
          partsReplaced: true,
          nextServiceDate: true,
          nextServiceOdometerKm: true,
          schedule: { select: { name: true } },
        },
      },
    },
    orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
  });

  const rows: MaintenanceRow[] = records.map((record) => ({
    expenseId: record.id,
    maintenanceRecordId: record.maintenanceRecord?.id ?? "",
    vehicleId: record.vehicleId,
    vehicleName: record.vehicle.name,
    occurredOn: record.occurredOn.toISOString(),
    amountMinor: record.amountMinor.toString(),
    currency: record.currency,
    serviceType: record.maintenanceRecord?.serviceType ?? "OTHER",
    technician: record.maintenanceRecord?.technician ?? null,
    partsReplaced: record.maintenanceRecord?.partsReplaced ?? null,
    description: record.description,
    odometerKm: record.odometerKm,
    vendor: record.vendor,
    scheduleName: record.maintenanceRecord?.schedule?.name ?? null,
    nextServiceDate: record.maintenanceRecord?.nextServiceDate?.toISOString() ?? null,
    nextServiceOdometerKm: record.maintenanceRecord?.nextServiceOdometerKm ?? null,
  }));

  const totalMinor = rows.reduce((sum, row) => sum + BigInt(row.amountMinor), 0n);
  const byTypeMap = new Map<string, { count: number; amountMinor: bigint }>();
  for (const row of rows) {
    const current = byTypeMap.get(row.serviceType) ?? { count: 0, amountMinor: 0n };
    byTypeMap.set(row.serviceType, {
      count: current.count + 1,
      amountMinor: current.amountMinor + BigInt(row.amountMinor),
    });
  }

  return {
    rows,
    totalMinor: totalMinor.toString(),
    count: rows.length,
    averageMinor:
      rows.length > 0
        ? (totalMinor / BigInt(rows.length)).toString()
        : "0",
    byType: [...byTypeMap.entries()]
      .map(([serviceType, value]) => ({
        serviceType,
        count: value.count,
        amountMinor: value.amountMinor.toString(),
      }))
      .sort((a, b) => Number(BigInt(b.amountMinor) - BigInt(a.amountMinor))),
    currency: settings.baseCurrency,
    distanceUnit: settings.distanceUnit,
    rangeLabel: period.label,
  };
}

export type MaintenanceDetail = {
  expenseId: string;
  vehicleId: string;
  vehicleName: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  serviceType: string;
  technician: string | null;
  partsReplaced: string | null;
  description: string | null;
  notes: string | null;
  vendor: string | null;
  paymentMethod: string | null;
  odometerKm: number | null;
  warrantyUntil: string | null;
  warrantyNotes: string | null;
  nextServiceDate: string | null;
  nextServiceOdometerKm: number | null;
  scheduleId: string | null;
  componentReplacement: {
    componentId: string;
    brand: string | null;
    modelSpec: string | null;
  } | null;
  attachments: Array<{ id: string; url: string; originalName: string }>;
};

export async function getMaintenanceDetail(
  expenseId: string,
): Promise<MaintenanceDetail | null> {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      vehicle: { select: { id: true, name: true } },
      maintenanceRecord: {
        include: {
          componentReplacements: {
            select: { componentId: true, brand: true, modelSpec: true },
          },
        },
      },
      attachments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!expense?.maintenanceRecord) return null;

  const replacement = expense.maintenanceRecord.componentReplacements[0] ?? null;

  return {
    expenseId: expense.id,
    vehicleId: expense.vehicleId,
    vehicleName: expense.vehicle.name,
    occurredOn: expense.occurredOn.toISOString(),
    amountMinor: expense.amountMinor.toString(),
    currency: expense.currency,
    serviceType: expense.maintenanceRecord.serviceType,
    technician: expense.maintenanceRecord.technician,
    partsReplaced: expense.maintenanceRecord.partsReplaced,
    description: expense.description,
    notes: expense.notes,
    vendor: expense.vendor,
    paymentMethod: expense.paymentMethod,
    odometerKm: expense.odometerKm,
    warrantyUntil: expense.maintenanceRecord.warrantyUntil?.toISOString() ?? null,
    warrantyNotes: expense.maintenanceRecord.warrantyNotes,
    nextServiceDate: expense.maintenanceRecord.nextServiceDate?.toISOString() ?? null,
    nextServiceOdometerKm: expense.maintenanceRecord.nextServiceOdometerKm,
    scheduleId: expense.maintenanceRecord.scheduleId,
    componentReplacement: replacement
      ? {
          componentId: replacement.componentId,
          brand: replacement.brand,
          modelSpec: replacement.modelSpec,
        }
      : null,
    attachments: expense.attachments.map((attachment) => ({
      id: attachment.id,
      url: `/api/attachments/${attachment.id}`,
      originalName: attachment.originalName,
    })),
  };
}

export type ScheduleRow = {
  id: string;
  vehicleId: string;
  vehicleName: string;
  name: string;
  serviceType: string;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastServiceDate: string | null;
  nextDueDate: string | null;
  nextDueOdometerKm: number | null;
  isActive: boolean;
  status: "overdue" | "soon" | "upcoming";
  detail: string;
};

export async function getSchedulesList({
  vehicleId,
}: {
  vehicleId?: string;
}): Promise<{ schedules: ScheduleRow[]; vehicleOptions: Array<{ id: string; name: string }> }> {
  const settings = await getSettings();
  const [schedules, vehicles] = await Promise.all([
    prisma.maintenanceSchedule.findMany({
      where: { vehicle: { isArchived: false }, ...(vehicleId ? { vehicleId } : {}) },
      include: {
        vehicle: {
          select: {
            id: true,
            name: true,
            currentOdometerKm: true,
            isArchived: true,
            insuranceExpiryDate: true,
            registrationExpiryDate: true,
          },
        },
      },
      orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }],
    }),
    prisma.vehicle.findMany({
      where: { isArchived: false },
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const reminders = computeReminders({
    schedules: schedules.map((schedule) => ({
      id: schedule.id,
      name: schedule.name,
      nextDueDate: schedule.nextDueDate,
      nextDueOdometerKm: schedule.nextDueOdometerKm,
      isActive: schedule.isActive,
      vehicle: {
        id: schedule.vehicle.id,
        name: schedule.vehicle.name,
        currentOdometerKm: schedule.vehicle.currentOdometerKm,
        isArchived: schedule.vehicle.isArchived,
        insuranceExpiryDate: null,
        registrationExpiryDate: null,
      },
    })),
    vehicles: [],
    leadDays: settings.reminderLeadDays,
    leadKm: settings.reminderLeadKm,
    distanceUnit: settings.distanceUnit,
  });
  const statusMap = new Map(
    reminders.map((reminder) => [reminder.id.replace("schedule-", ""), reminder]),
  );

  return {
    schedules: schedules.map((schedule) => {
      const reminder = statusMap.get(schedule.id);
      return {
        id: schedule.id,
        vehicleId: schedule.vehicleId,
        vehicleName: schedule.vehicle.name,
        name: schedule.name,
        serviceType: schedule.serviceType,
        intervalKm: schedule.intervalKm,
        intervalMonths: schedule.intervalMonths,
        lastServiceDate: schedule.lastServiceDate?.toISOString() ?? null,
        nextDueDate: schedule.nextDueDate?.toISOString() ?? null,
        nextDueOdometerKm: schedule.nextDueOdometerKm,
        isActive: schedule.isActive,
        status: reminder?.status ?? "upcoming",
        detail: reminder?.detail ?? "No due trigger set",
      };
    }),
    vehicleOptions: vehicles,
  };
}

export type ScheduleDetail = {
  id: string;
  vehicleId: string;
  name: string;
  serviceType: string;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastServiceDate: string | null;
  lastServiceOdometerKm: number | null;
  nextDueDate: string | null;
  nextDueOdometerKm: number | null;
  notes: string | null;
  isActive: boolean;
};

export async function getScheduleDetail(
  scheduleId: string,
): Promise<ScheduleDetail | null> {
  const schedule = await prisma.maintenanceSchedule.findUnique({
    where: { id: scheduleId },
  });
  if (!schedule) return null;
  return {
    id: schedule.id,
    vehicleId: schedule.vehicleId,
    name: schedule.name,
    serviceType: schedule.serviceType,
    intervalKm: schedule.intervalKm,
    intervalMonths: schedule.intervalMonths,
    lastServiceDate: schedule.lastServiceDate?.toISOString() ?? null,
    lastServiceOdometerKm: schedule.lastServiceOdometerKm,
    nextDueDate: schedule.nextDueDate?.toISOString() ?? null,
    nextDueOdometerKm: schedule.nextDueOdometerKm,
    notes: schedule.notes,
    isActive: schedule.isActive,
  };
}
