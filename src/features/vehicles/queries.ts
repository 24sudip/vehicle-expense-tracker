import "server-only";
import { prisma } from "@/lib/db";
import { addDays } from "date-fns";
import { computeRecordedDistance } from "@/lib/calculations/dashboard";
import { computeVehicleMileage } from "@/lib/calculations/mileage";
import { computeReminders } from "@/lib/calculations/reminders";
import { getSettings } from "@/lib/server/settings";
import { EXPENSE_GROUP_LABELS } from "@/lib/constants";

export type VehicleListItem = {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  category: string;
  bodyStyle: string | null;
  registrationNumber: string | null;
  currentOdometerKm: number;
  odometerUnit: "KM" | "MI";
  isArchived: boolean;
  isDemo: boolean;
  photoUrl: string | null;
  expenseCount: number;
  lifetimeSpendMinor: string;
  lastServiceOn: string | null;
};

export async function getVehiclesList({
  q,
  tab,
}: {
  q?: string;
  tab?: string;
}): Promise<VehicleListItem[]> {
  const archived = tab === "archived";
  const term = q?.trim().slice(0, 80) ?? "";

  const vehicles = await prisma.vehicle.findMany({
    where: {
      isArchived: archived,
      ...(term
        ? {
            OR: [
              { name: { contains: term } },
              { manufacturer: { contains: term } },
              { model: { contains: term } },
              { registrationNumber: { contains: term } },
            ],
          }
        : {}),
    },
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
      isArchived: true,
      isDemo: true,
      photoPath: true,
      createdAt: true,
    },
    orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }],
  });

  const ids = vehicles.map((vehicle) => vehicle.id);
  const [totals, counts, lastServices] = await Promise.all([
    prisma.expense.groupBy({
      by: ["vehicleId"],
      where: { vehicleId: { in: ids } },
      _sum: { amountMinor: true },
    }),
    prisma.expense.groupBy({
      by: ["vehicleId"],
      where: { vehicleId: { in: ids } },
      _count: { _all: true },
    }),
    prisma.expense.findMany({
      where: { vehicleId: { in: ids }, maintenanceRecord: { isNot: null } },
      select: { vehicleId: true, occurredOn: true },
      orderBy: { occurredOn: "desc" },
      distinct: ["vehicleId"],
    }),
  ]);

  const totalMap = new Map(totals.map((row) => [row.vehicleId, row._sum.amountMinor ?? 0n]));
  const countMap = new Map(counts.map((row) => [row.vehicleId, row._count._all]));
  const serviceMap = new Map(lastServices.map((row) => [row.vehicleId, row.occurredOn]));

  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    name: vehicle.name,
    manufacturer: vehicle.manufacturer,
    model: vehicle.model,
    category: vehicle.category,
    bodyStyle: vehicle.bodyStyle,
    registrationNumber: vehicle.registrationNumber,
    currentOdometerKm: vehicle.currentOdometerKm,
    odometerUnit: vehicle.odometerUnit,
    isArchived: vehicle.isArchived,
    isDemo: vehicle.isDemo,
    photoUrl: vehicle.photoPath ? `/api/vehicles/${vehicle.id}/photo` : null,
    expenseCount: countMap.get(vehicle.id) ?? 0,
    lifetimeSpendMinor: (totalMap.get(vehicle.id) ?? 0n).toString(),
    lastServiceOn: serviceMap.get(vehicle.id)?.toISOString() ?? null,
  }));
}

export type VehicleDetailExpense = {
  id: string;
  occurredOn: string;
  amountMinor: string;
  description: string | null;
  vendor: string | null;
  odometerKm: number | null;
  categoryName: string;
  categoryGroup: string;
  kind: "general" | "fuel" | "maintenance";
  quantity: number | null;
  fuelUnit: string | null;
  fillType: string | null;
  serviceType: string | null;
};

export type VehicleDetail = {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  variant: string | null;
  category: string;
  bodyStyle: string | null;
  modelYear: number | null;
  registrationNumber: string | null;
  registrationDate: string | null;
  purchaseDate: string | null;
  purchasePriceMinor: string | null;
  currentOdometerKm: number;
  odometerUnit: "KM" | "MI";
  fuelType: string;
  engineCapacityCc: number | null;
  batteryCapacityKwh: number | null;
  transmission: string | null;
  color: string | null;
  vin: string | null;
  engineNumber: string | null;
  insuranceExpiryDate: string | null;
  registrationExpiryDate: string | null;
  photoUrl: string | null;
  notes: string | null;
  isArchived: boolean;
  isDemo: boolean;
  currency: string;
  distanceUnit: "KM" | "MI";
  dateFormat: string;
  summary: {
    lifetimeSpendMinor: string;
    fuelSpendMinor: string;
    maintenanceSpendMinor: string;
    partsSpendMinor: string;
    distanceKm: number;
    costPerKm: number | null;
    ownershipCostMinor: string;
    fuelEfficiency: number | null;
    fuelEfficiencyUnit: "KM_PER_LITRE" | "LITRES_PER_100KM";
    expenseCount: number;
  };
  groupSpend: Array<{ group: string; name: string; amountMinor: string }>;
  expenses: VehicleDetailExpense[];
  fuelEntries: VehicleDetailExpense[];
  maintenanceEntries: VehicleDetailExpense[];
  odometerHistory: Array<{
    id: string;
    date: string;
    readingKm: number;
    kind: string;
    note: string | null;
  }>;
  schedules: Array<{
    id: string;
    name: string;
    serviceType: string;
    intervalKm: number | null;
    intervalMonths: number | null;
    nextDueDate: string | null;
    nextDueOdometerKm: number | null;
    status: "overdue" | "soon" | "upcoming" | "none";
    detail: string;
  }>;
  components: Array<{
    id: string;
    componentName: string;
    replacedOn: string;
    odometerKm: number;
    brand: string | null;
    modelSpec: string | null;
    warrantyExpiresOn: string | null;
    costMinor: string | null;
    costNote: string;
  }>;
};

export async function getVehicleDetail(vehicleId: string): Promise<VehicleDetail | null> {
  const [vehicle, settings] = await Promise.all([
    prisma.vehicle.findUnique({
      where: { id: vehicleId },
      include: {
        schedules: { orderBy: [{ nextDueDate: "asc" }, { createdAt: "asc" }] },
        odometerEntries: { orderBy: [{ recordedOn: "desc" }, { createdAt: "desc" }] },
        componentReplacements: {
          include: { component: true },
          orderBy: { replacedOn: "desc" },
        },
        expenses: {
          include: {
            category: { select: { name: true, group: true } },
            fuelRecord: true,
            maintenanceRecord: true,
          },
          orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
        },
      },
    }),
    getSettings(),
  ]);

  if (!vehicle) return null;

  const expenses = vehicle.expenses.map((expense) => ({
    id: expense.id,
    occurredOn: expense.occurredOn.toISOString(),
    amountMinor: expense.amountMinor.toString(),
    description: expense.description,
    vendor: expense.vendor,
    odometerKm: expense.odometerKm,
    categoryName: expense.category.name,
    categoryGroup: expense.category.group,
    kind: expense.fuelRecord
      ? ("fuel" as const)
      : expense.maintenanceRecord
        ? ("maintenance" as const)
        : ("general" as const),
    quantity: expense.fuelRecord?.quantity ?? null,
    fuelUnit: expense.fuelRecord?.unit ?? null,
    fillType: expense.fuelRecord?.fillType ?? null,
    serviceType: expense.maintenanceRecord?.serviceType ?? null,
  }));

  const lifetimeSpendMinor = vehicle.expenses.reduce(
    (sum, expense) => sum + expense.amountMinor,
    0n,
  );
  const fuelSpendMinor = vehicle.expenses
    .filter((expense) => expense.category.group === "FUEL")
    .reduce((sum, expense) => sum + expense.amountMinor, 0n);
  const maintenanceSpendMinor = vehicle.expenses
    .filter((expense) => expense.category.group === "MAINTENANCE")
    .reduce((sum, expense) => sum + expense.amountMinor, 0n);
  const partsSpendMinor = vehicle.expenses
    .filter((expense) => expense.category.group === "PARTS")
    .reduce((sum, expense) => sum + expense.amountMinor, 0n);

  const readings = [
    ...vehicle.expenses
      .filter((expense) => expense.odometerKm !== null)
      .map((expense) => ({
        vehicleId,
        date: expense.occurredOn,
        odometerKm: expense.odometerKm as number,
      })),
    ...vehicle.odometerEntries.map((entry) => ({
      vehicleId,
      date: entry.recordedOn,
      odometerKm: entry.readingKm,
    })),
  ];
  const distanceKm = computeRecordedDistance(
    readings,
    new Date(Date.UTC(2000, 0, 1)),
    addDays(new Date(), 1),
  );

  const mileage = computeVehicleMileage(
    vehicle.expenses
      .filter((expense) => expense.fuelRecord)
      .map((expense) => ({
        id: expense.id,
        vehicleId,
        date: expense.occurredOn,
        odometerKm: expense.odometerKm,
        quantity: expense.fuelRecord?.quantity ?? 0,
        unit: expense.fuelRecord?.unit ?? "LITRE",
        fillType: expense.fuelRecord?.fillType ?? "UNKNOWN",
        fuelType: vehicle.fuelType,
      })),
  );

  const groupTotals = new Map<string, bigint>();
  for (const expense of vehicle.expenses) {
    const group = expense.category.group;
    groupTotals.set(group, (groupTotals.get(group) ?? 0n) + expense.amountMinor);
  }

  const scheduleReminders = computeReminders({
    schedules: vehicle.schedules.map((schedule) => ({
      id: schedule.id,
      name: schedule.name,
      nextDueDate: schedule.nextDueDate,
      nextDueOdometerKm: schedule.nextDueOdometerKm,
      isActive: schedule.isActive,
      vehicle: {
        id: vehicle.id,
        name: vehicle.name,
        currentOdometerKm: vehicle.currentOdometerKm,
        isArchived: vehicle.isArchived,
        insuranceExpiryDate: null,
        registrationExpiryDate: null,
      },
    })),
    vehicles: [],
    leadDays: settings.reminderLeadDays,
    leadKm: settings.reminderLeadKm,
    distanceUnit: settings.distanceUnit,
  });
  const scheduleReminderMap = new Map(
    scheduleReminders.map((reminder) => [reminder.id.replace("schedule-", ""), reminder]),
  );

  const odometerHistory = [
    ...vehicle.expenses
      .filter((expense) => expense.odometerKm !== null)
      .map((expense) => ({
        id: `expense-${expense.id}`,
        date: expense.occurredOn.toISOString(),
        readingKm: expense.odometerKm as number,
        kind: "EXPENSE",
        note: expense.description,
      })),
    ...vehicle.odometerEntries.map((entry) => ({
      id: `entry-${entry.id}`,
      date: entry.recordedOn.toISOString(),
      readingKm: entry.readingKm,
      kind: entry.kind,
      note: entry.note,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const ownershipCostMinor =
    lifetimeSpendMinor + (vehicle.purchasePriceMinor ?? 0n);
  const costPerKm =
    distanceKm > 0 ? Number(lifetimeSpendMinor) / 100 / distanceKm : null;

  return {
    id: vehicle.id,
    name: vehicle.name,
    manufacturer: vehicle.manufacturer,
    model: vehicle.model,
    variant: vehicle.variant,
    category: vehicle.category,
    bodyStyle: vehicle.bodyStyle,
    modelYear: vehicle.modelYear,
    registrationNumber: vehicle.registrationNumber,
    registrationDate: vehicle.registrationDate?.toISOString() ?? null,
    purchaseDate: vehicle.purchaseDate?.toISOString() ?? null,
    purchasePriceMinor: vehicle.purchasePriceMinor?.toString() ?? null,
    currentOdometerKm: vehicle.currentOdometerKm,
    odometerUnit: vehicle.odometerUnit,
    fuelType: vehicle.fuelType,
    engineCapacityCc: vehicle.engineCapacityCc,
    batteryCapacityKwh: vehicle.batteryCapacityKwh,
    transmission: vehicle.transmission,
    color: vehicle.color,
    vin: vehicle.vin,
    engineNumber: vehicle.engineNumber,
    insuranceExpiryDate: vehicle.insuranceExpiryDate?.toISOString() ?? null,
    registrationExpiryDate: vehicle.registrationExpiryDate?.toISOString() ?? null,
    photoUrl: vehicle.photoPath ? `/api/vehicles/${vehicle.id}/photo` : null,
    notes: vehicle.notes,
    isArchived: vehicle.isArchived,
    isDemo: vehicle.isDemo,
    currency: settings.baseCurrency,
    distanceUnit: settings.distanceUnit,
    dateFormat: settings.dateFormat,
    summary: {
      lifetimeSpendMinor: lifetimeSpendMinor.toString(),
      fuelSpendMinor: fuelSpendMinor.toString(),
      maintenanceSpendMinor: maintenanceSpendMinor.toString(),
      partsSpendMinor: partsSpendMinor.toString(),
      distanceKm,
      costPerKm,
      ownershipCostMinor: ownershipCostMinor.toString(),
      fuelEfficiency: mileage.kmPerLitre,
      fuelEfficiencyUnit: settings.fuelEconomyUnit,
      expenseCount: vehicle.expenses.length,
    },
    groupSpend: [...groupTotals.entries()].map(([group, amount]) => ({
      group,
      name: EXPENSE_GROUP_LABELS[group] ?? group,
      amountMinor: amount.toString(),
    })),
    expenses,
    fuelEntries: expenses.filter((expense) => expense.kind === "fuel"),
    maintenanceEntries: expenses.filter((expense) => expense.kind === "maintenance"),
    odometerHistory,
    schedules: vehicle.schedules.map((schedule) => {
      const reminder = scheduleReminderMap.get(schedule.id);
      return {
        id: schedule.id,
        name: schedule.name,
        serviceType: schedule.serviceType,
        intervalKm: schedule.intervalKm,
        intervalMonths: schedule.intervalMonths,
        nextDueDate: schedule.nextDueDate?.toISOString() ?? null,
        nextDueOdometerKm: schedule.nextDueOdometerKm,
        status: reminder?.status ?? ("none" as const),
        detail: reminder?.detail ?? "No due trigger set",
      };
    }),
    components: vehicle.componentReplacements.map((replacement) => {
      const linkedExpense = vehicle.expenses.find(
        (expense) => expense.id === replacement.expenseId,
      );
      return {
        id: replacement.id,
        componentName: replacement.component.name,
        replacedOn: replacement.replacedOn.toISOString(),
        odometerKm: replacement.odometerKm,
        brand: replacement.brand,
        modelSpec: replacement.modelSpec,
        warrantyExpiresOn: replacement.warrantyExpiresOn?.toISOString() ?? null,
        costMinor: linkedExpense?.amountMinor.toString() ?? null,
        costNote: linkedExpense
          ? "Separate part expense"
          : replacement.maintenanceRecordId
            ? "Included in maintenance"
            : "Cost not recorded",
      };
    }),
  };
}
