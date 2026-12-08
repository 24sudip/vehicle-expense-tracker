import "server-only";
import { addDays } from "date-fns";
import { prisma } from "@/lib/db";
import { getPeriodRange, monthsInRange, type PeriodPreset } from "@/lib/dates";
import { computeRecordedDistance, buildTrendBuckets, percentageChange } from "@/lib/calculations/dashboard";
import { computeVehicleMileage } from "@/lib/calculations/mileage";
import { computeReminders } from "@/lib/calculations/reminders";
import { getSettings } from "@/lib/server/settings";
import { EXPENSE_GROUP_COLORS, EXPENSE_GROUP_LABELS } from "@/lib/constants";

export type DashboardSlice = {
  key: string;
  name: string;
  color: string;
  amountMinor: string;
  amount: number;
};

export type DashboardVehicle = {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  category: string;
  bodyStyle: string | null;
  registrationNumber: string | null;
  currentOdometerKm: number;
  odometerUnit: "KM" | "MI";
  isDemo: boolean;
  lifetimeSpendMinor: string;
  lastServiceOn: string | null;
  reminderStatus: "overdue" | "soon" | "upcoming" | null;
  reminderTitle: string | null;
};

export type DashboardRecentExpense = {
  id: string;
  occurredOn: string;
  amountMinor: string;
  description: string | null;
  categoryName: string;
  categoryGroup: string;
  vehicleName: string;
  odometerKm: number | null;
  vendor: string | null;
};

export type DashboardReminder = {
  id: string;
  title: string;
  vehicleName: string;
  status: "overdue" | "soon" | "upcoming";
  detail: string;
  href: string;
};

export type QuickOption = {
  id: string;
  name: string;
  group?: string;
};

export type DashboardData = {
  preset: PeriodPreset;
  range: { from: string; to: string; label: string };
  currency: string;
  ownerName: string | null;
  distanceUnit: "KM" | "MI";
  fuelEconomyUnit: "KM_PER_LITRE" | "LITRES_PER_100KM";
  demoActive: boolean;
  metrics: {
    totalExpensesMinor: string;
    previousExpensesMinor: string;
    expenseChangePct: number | null;
    totalDistanceKm: number;
    averageMonthlyMinor: string;
    averageFuelEfficiency: number | null;
    vehicleCount: number;
    upcomingMaintenance: number;
    expenseCount: number;
  };
  vehicles: DashboardVehicle[];
  slices: DashboardSlice[];
  trend: {
    granularity: "day" | "week" | "month";
    points: Array<{ label: string; amount: number; amountMinor: string }>;
  };
  recent: DashboardRecentExpense[];
  reminders: DashboardReminder[];
  quick: {
    vehicles: QuickOption[];
    categories: QuickOption[];
    defaultVehicleId: string | null;
  };
  hasMoreVehicles: boolean;
};

function toAmountNumber(value: bigint | null | undefined): number {
  if (!value) return 0;
  return Number(value) / 100;
}

export async function getDashboardData(
  rawParams: Record<string, string | string[] | undefined>,
): Promise<DashboardData> {
  const settings = await getSettings();
  const presetParam = Array.isArray(rawParams.range)
    ? rawParams.range[0]
    : rawParams.range;
  const preset: PeriodPreset =
    presetParam === "THIS_MONTH" ||
    presetParam === "LAST_MONTH" ||
    presetParam === "LAST_3_MONTHS" ||
    presetParam === "LAST_6_MONTHS" ||
    presetParam === "THIS_YEAR" ||
    presetParam === "LAST_YEAR" ||
    presetParam === "ALL_TIME" ||
    presetParam === "CUSTOM"
      ? presetParam
      : (settings.defaultDashboardRange as PeriodPreset);

  const customFrom = Array.isArray(rawParams.from) ? rawParams.from[0] : rawParams.from;
  const customTo = Array.isArray(rawParams.to) ? rawParams.to[0] : rawParams.to;
  const range = getPeriodRange(preset, undefined, customFrom, customTo);
  const previousRange = (() => {
    const days = Math.max(
      1,
      Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000) + 1,
    );
    const previousTo = addDays(range.from, -1);
    return { from: addDays(previousTo, -(days - 1)), to: previousTo };
  })();

  const periodFilter = {
    occurredOn: { gte: range.from, lte: range.to },
  };

  const [
    expenses,
    previousAggregate,
    vehicles,
    allTimeTotals,
    lastServices,
    schedules,
    fuelEntries,
    odometerExpenses,
    odometerEntries,
    recent,
    quickVehicles,
    quickCategories,
    demoCount,
  ] = await Promise.all([
    prisma.expense.findMany({
      where: {
        ...periodFilter,
        vehicle: { isArchived: false },
      },
      select: {
        id: true,
        occurredOn: true,
        amountMinor: true,
        odometerKm: true,
        description: true,
        vendor: true,
        category: { select: { name: true, group: true } },
        vehicle: { select: { name: true } },
      },
      orderBy: { occurredOn: "desc" },
    }),
    prisma.expense.aggregate({
      where: {
        occurredOn: { gte: previousRange.from, lte: previousRange.to },
        vehicle: { isArchived: false },
      },
      _sum: { amountMinor: true },
    }),
    prisma.vehicle.findMany({
      where: { isArchived: false },
      select: {
        id: true,
        name: true,
        manufacturer: true,
        model: true,
        category: true,
        bodyStyle: true,
        registrationNumber: true,
        currentOdometerKm: true,
        odometerUnit: true,
        isDemo: true,
        isArchived: true,
        insuranceExpiryDate: true,
        registrationExpiryDate: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.expense.groupBy({
      by: ["vehicleId"],
      where: { vehicle: { isArchived: false } },
      _sum: { amountMinor: true },
    }),
    prisma.expense.findMany({
      where: {
        maintenanceRecord: { isNot: null },
        vehicle: { isArchived: false },
      },
      select: { vehicleId: true, occurredOn: true },
      orderBy: { occurredOn: "desc" },
      distinct: ["vehicleId"],
    }),
    prisma.maintenanceSchedule.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        nextDueDate: true,
        nextDueOdometerKm: true,
        isActive: true,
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
    }),
    prisma.fuelRecord.findMany({
      where: {
        expense: {
          occurredOn: { lte: range.to },
          vehicle: { isArchived: false },
        },
      },
      select: {
        quantity: true,
        unit: true,
        fillType: true,
        fuelType: true,
        expense: {
          select: {
            id: true,
            occurredOn: true,
            odometerKm: true,
            vehicleId: true,
          },
        },
      },
    }),
    prisma.expense.findMany({
      where: {
        occurredOn: { lte: range.to },
        odometerKm: { not: null },
        vehicle: { isArchived: false },
      },
      select: { vehicleId: true, occurredOn: true, odometerKm: true },
    }),
    prisma.odometerEntry.findMany({
      where: {
        recordedOn: { lte: range.to },
        vehicle: { isArchived: false },
      },
      select: { vehicleId: true, recordedOn: true, readingKm: true },
    }),
    prisma.expense.findMany({
      where: {
        ...periodFilter,
        vehicle: { isArchived: false },
      },
      select: {
        id: true,
        occurredOn: true,
        amountMinor: true,
        description: true,
        vendor: true,
        odometerKm: true,
        category: { select: { name: true, group: true } },
        vehicle: { select: { name: true } },
      },
      orderBy: { occurredOn: "desc" },
      take: 5,
    }),
    prisma.vehicle.findMany({
      where: { isArchived: false },
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.expenseCategory.findMany({
      where: {
        isArchived: false,
        group: { in: ["PARTS", "REPAIRS", "RUNNING_COSTS", "OTHER"] },
      },
      select: { id: true, name: true, group: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.vehicle.count({ where: { isDemo: true } }),
  ]);

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amountMinor, 0n);
  const previousTotal = previousAggregate._sum.amountMinor ?? 0n;

  const readings = [
    ...odometerExpenses
      .filter((e) => e.odometerKm !== null)
      .map((e) => ({
        vehicleId: e.vehicleId,
        date: e.occurredOn,
        odometerKm: e.odometerKm as number,
      })),
    ...odometerEntries.map((e) => ({
      vehicleId: e.vehicleId,
      date: e.recordedOn,
      odometerKm: e.readingKm,
    })),
  ];
  const totalDistanceKm = computeRecordedDistance(readings, range.from, range.to);

  // Valid fuel segments ending inside the selected period.
  const fuelByVehicle = new Map<string, typeof fuelEntries>();
  for (const entry of fuelEntries) {
    const list = fuelByVehicle.get(entry.expense.vehicleId) ?? [];
    list.push(entry);
    fuelByVehicle.set(entry.expense.vehicleId, list);
  }
  let segmentDistance = 0;
  let segmentFuel = 0;
  for (const list of fuelByVehicle.values()) {
    const mileage = computeVehicleMileage(
      list.map((entry) => ({
        id: entry.expense.id,
        vehicleId: entry.expense.vehicleId,
        date: entry.expense.occurredOn,
        odometerKm: entry.expense.odometerKm,
        quantity: entry.quantity,
        unit: entry.unit,
        fillType: entry.fillType,
        fuelType: entry.fuelType,
      })),
    );
    for (const segment of mileage.segments) {
      if (segment.endDate >= range.from && segment.endDate <= range.to) {
        segmentDistance += segment.distanceKm;
        segmentFuel += segment.fuelUsed;
      }
    }
  }
  const averageFuelEfficiency =
    segmentFuel > 0 ? segmentDistance / segmentFuel : null;

  const reminders = computeReminders({
    schedules,
    vehicles,
    leadDays: settings.reminderLeadDays,
    leadKm: settings.reminderLeadKm,
    distanceUnit: settings.distanceUnit,
  });

  const remindersByVehicle = new Map<string, (typeof reminders)[number]>();
  for (const reminder of reminders) {
    if (!remindersByVehicle.has(reminder.vehicleId)) {
      remindersByVehicle.set(reminder.vehicleId, reminder);
    }
  }

  const totalsByVehicle = new Map(
    allTimeTotals.map((row) => [row.vehicleId, row._sum.amountMinor ?? 0n]),
  );
  const lastServiceByVehicle = new Map(
    lastServices.map((row) => [row.vehicleId, row.occurredOn]),
  );

  const vehicleCards: DashboardVehicle[] = vehicles.map((vehicle) => {
    const reminder = remindersByVehicle.get(vehicle.id);
    return {
      id: vehicle.id,
      name: vehicle.name,
      manufacturer: vehicle.manufacturer,
      model: vehicle.model,
      category: vehicle.category,
      bodyStyle: vehicle.bodyStyle,
      registrationNumber: vehicle.registrationNumber,
      currentOdometerKm: vehicle.currentOdometerKm,
      odometerUnit: vehicle.odometerUnit,
      isDemo: vehicle.isDemo,
      lifetimeSpendMinor: (totalsByVehicle.get(vehicle.id) ?? 0n).toString(),
      lastServiceOn: lastServiceByVehicle.get(vehicle.id)?.toISOString() ?? null,
      reminderStatus: reminder?.status ?? null,
      reminderTitle: reminder?.title ?? null,
    };
  });

  const groupTotals = new Map<string, bigint>();
  for (const expense of expenses) {
    const group = expense.category.group;
    groupTotals.set(group, (groupTotals.get(group) ?? 0n) + expense.amountMinor);
  }
  const slices: DashboardSlice[] = [...groupTotals.entries()]
    .sort((a, b) => Number(b[1] - a[1]))
    .map(([group, amount]) => ({
      key: group,
      name: EXPENSE_GROUP_LABELS[group] ?? group,
      color: EXPENSE_GROUP_COLORS[group] ?? "#B9C7D1",
      amountMinor: amount.toString(),
      amount: toAmountNumber(amount),
    }));

  const { granularity, buckets } = buildTrendBuckets(range.from, range.to);
  const points = buckets.map((bucket) => {
    let total = 0n;
    for (const expense of expenses) {
      if (expense.occurredOn >= bucket.from && expense.occurredOn <= bucket.to) {
        total += expense.amountMinor;
      }
    }
    return {
      label: bucket.label,
      amount: toAmountNumber(total),
      amountMinor: total.toString(),
    };
  });

  return {
    preset,
    range: {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      label: range.label,
    },
    currency: settings.baseCurrency,
    ownerName: settings.ownerName,
    distanceUnit: settings.distanceUnit,
    fuelEconomyUnit: settings.fuelEconomyUnit,
    demoActive: demoCount > 0,
    metrics: {
      totalExpensesMinor: totalExpenses.toString(),
      previousExpensesMinor: previousTotal.toString(),
      expenseChangePct: percentageChange(
        toAmountNumber(totalExpenses),
        toAmountNumber(previousTotal),
      ),
      totalDistanceKm,
      averageMonthlyMinor: (
        (totalExpenses * 100n) /
        BigInt(Math.max(1, Math.round(monthsInRange(range.from, range.to) * 100)))
      ).toString(),
      averageFuelEfficiency,
      vehicleCount: vehicles.length,
      upcomingMaintenance: reminders.filter((item) => item.status !== "upcoming").length,
      expenseCount: expenses.length,
    },
    vehicles: vehicleCards,
    slices,
    trend: { granularity, points },
    recent: recent.map((expense) => ({
      id: expense.id,
      occurredOn: expense.occurredOn.toISOString(),
      amountMinor: expense.amountMinor.toString(),
      description: expense.description,
      categoryName: expense.category.name,
      categoryGroup: expense.category.group,
      vehicleName: expense.vehicle.name,
      odometerKm: expense.odometerKm,
      vendor: expense.vendor,
    })),
    reminders: reminders.slice(0, 6).map((reminder) => ({
      id: reminder.id,
      title: reminder.title,
      vehicleName: reminder.vehicleName,
      status: reminder.status,
      detail: reminder.detail,
      href: reminder.href,
    })),
    quick: {
      vehicles: quickVehicles,
      categories: quickCategories,
      defaultVehicleId: quickVehicles.some(
        (vehicle) => vehicle.id === settings.defaultVehicleId,
      )
        ? settings.defaultVehicleId
        : (quickVehicles[0]?.id ?? null),
    },
    hasMoreVehicles: vehicles.length > 4,
  };
}
