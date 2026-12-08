import "server-only";
import { eachMonthOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { prisma } from "@/lib/db";
import { getPeriodRange, monthsInRange, previousPeriod, type PeriodPreset } from "@/lib/dates";
import { computeRecordedDistance } from "@/lib/calculations/dashboard";
import { computeVehicleMileage } from "@/lib/calculations/mileage";
import { getSettings } from "@/lib/server/settings";
import { EXPENSE_GROUP_LABELS } from "@/lib/constants";

export const REPORT_TYPES = [
  { value: "overview", label: "Overview" },
  { value: "category-wise", label: "Category-wise" },
  { value: "vehicle-wise", label: "Vehicle-wise" },
  { value: "fuel", label: "Fuel & mileage" },
  { value: "maintenance", label: "Maintenance" },
] as const;

export type ReportType = (typeof REPORT_TYPES)[number]["value"];

export type ReportCategorySlice = {
  group: string;
  name: string;
  amountMinor: string;
  percent: number;
};

export type ReportVehicleRow = {
  vehicleId: string;
  name: string;
  registrationNumber: string | null;
  spendMinor: string;
  expenseCount: number;
  distanceKm: number;
  costPerKm: number | null;
  fuelSpendMinor: string;
  maintenanceSpendMinor: string;
  ownershipCostMinor: string;
  fuelEfficiency: number | null;
};

export type ReportMonthPoint = {
  label: string;
  amountMinor: string;
  amount: number;
};

export type ReportFuelSeries = {
  label: string;
  kmPerLitre: number | null;
  distanceKm: number;
  fuelUsed: number;
};

export type ReportMaintenanceType = {
  serviceType: string;
  count: number;
  amountMinor: string;
};

export type ReportsData = {
  type: ReportType;
  preset: PeriodPreset;
  range: { from: string; to: string; label: string };
  currency: string;
  distanceUnit: "KM" | "MI";
  fuelEconomyUnit: "KM_PER_LITRE" | "LITRES_PER_100KM";
  totals: {
    totalMinor: string;
    previousMinor: string;
    changePct: number | null;
    expenseCount: number;
    averageMonthlyMinor: string;
    distanceKm: number;
    costPerKm: number | null;
    fuelEfficiency: number | null;
    vehicles: number;
  };
  categories: ReportCategorySlice[];
  vehicles: ReportVehicleRow[];
  monthly: ReportMonthPoint[];
  fuelSeries: ReportFuelSeries[];
  maintenanceTypes: ReportMaintenanceType[];
  includePurchasePrice: boolean;
};

export async function getReportsData(
  rawParams: Record<string, string | string[] | undefined>,
): Promise<ReportsData> {
  const pick = (key: string) => {
    const value = rawParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const settings = await getSettings();
  const requestedType = pick("type");
  const type: ReportType = REPORT_TYPES.some((item) => item.value === requestedType)
    ? (requestedType as ReportType)
    : "overview";
  const rangeParam = pick("range");
  const preset: PeriodPreset = (
    [
      "THIS_MONTH",
      "LAST_MONTH",
      "LAST_3_MONTHS",
      "LAST_6_MONTHS",
      "THIS_YEAR",
      "LAST_YEAR",
      "ALL_TIME",
      "CUSTOM",
    ].includes(rangeParam ?? "")
      ? rangeParam
      : "THIS_YEAR"
  ) as PeriodPreset;
  const range = getPeriodRange(preset, undefined, pick("from"), pick("to"));
  const vehicleFilter = pick("vehicleId");
  const previousRange = previousPeriod(range);

  const [expenses, previousAggregate, vehicles, fuelRecords, odometerExpenses, odometerEntries] =
    await Promise.all([
      prisma.expense.findMany({
        where: {
          occurredOn: { gte: range.from, lte: range.to },
          vehicle: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
        },
        select: {
          id: true,
          vehicleId: true,
          amountMinor: true,
          occurredOn: true,
          odometerKm: true,
          category: { select: { name: true, group: true } },
          fuelRecord: { select: { quantity: true, unit: true, fillType: true, fuelType: true } },
          maintenanceRecord: { select: { serviceType: true } },
        },
        orderBy: { occurredOn: "asc" },
      }),
      prisma.expense.aggregate({
        where: {
          occurredOn: { gte: previousRange.from, lte: previousRange.to },
          vehicle: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
        },
        _sum: { amountMinor: true },
      }),
      prisma.vehicle.findMany({
        where: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
        select: {
          id: true,
          name: true,
          registrationNumber: true,
          purchasePriceMinor: true,
          fuelType: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.fuelRecord.findMany({
        where: {
          expense: {
            occurredOn: { lte: range.to },
            vehicle: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
          },
        },
        select: {
          quantity: true,
          unit: true,
          fillType: true,
          fuelType: true,
          expense: {
            select: { id: true, occurredOn: true, odometerKm: true, vehicleId: true },
          },
        },
      }),
      prisma.expense.findMany({
        where: {
          occurredOn: { lte: range.to },
          odometerKm: { not: null },
          vehicle: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
        },
        select: { vehicleId: true, occurredOn: true, odometerKm: true },
      }),
      prisma.odometerEntry.findMany({
        where: {
          recordedOn: { lte: range.to },
          vehicle: { isArchived: false, ...(vehicleFilter ? { id: vehicleFilter } : {}) },
        },
        select: { vehicleId: true, recordedOn: true, readingKm: true },
      }),
    ]);

  const vehicleIds = vehicles.map((vehicle) => vehicle.id);
  const allTimeSpendByVehicle = await prisma.expense.groupBy({
    by: ["vehicleId"],
    where: { vehicleId: { in: vehicleIds } },
    _sum: { amountMinor: true },
  });
  const lifetimeMap = new Map(
    allTimeSpendByVehicle.map((row) => [row.vehicleId, row._sum.amountMinor ?? 0n]),
  );

  const totalMinor = expenses.reduce((sum, expense) => sum + expense.amountMinor, 0n);
  const previousMinor = previousAggregate._sum.amountMinor ?? 0n;
  const months = Math.max(1, monthsInRange(range.from, range.to));

  const readings = [
    ...odometerExpenses
      .filter((expense) => expense.odometerKm !== null)
      .map((expense) => ({
        vehicleId: expense.vehicleId,
        date: expense.occurredOn,
        odometerKm: expense.odometerKm as number,
      })),
    ...odometerEntries.map((entry) => ({
      vehicleId: entry.vehicleId,
      date: entry.recordedOn,
      odometerKm: entry.readingKm,
    })),
  ];
  const totalDistanceKm = computeRecordedDistance(readings, range.from, range.to);

  const categoryMap = new Map<string, { name: string; amountMinor: bigint }>();
  for (const expense of expenses) {
    const current = categoryMap.get(expense.category.group) ?? {
      name: EXPENSE_GROUP_LABELS[expense.category.group] ?? expense.category.group,
      amountMinor: 0n,
    };
    categoryMap.set(expense.category.group, {
      name: current.name,
      amountMinor: current.amountMinor + expense.amountMinor,
    });
  }
  const categories: ReportCategorySlice[] = [...categoryMap.entries()]
    .map(([group, value]) => ({
      group,
      name: value.name,
      amountMinor: value.amountMinor.toString(),
      percent:
        totalMinor > 0n ? (Number(value.amountMinor) / Number(totalMinor)) * 100 : 0,
    }))
    .sort((a, b) => Number(BigInt(b.amountMinor) - BigInt(a.amountMinor)));

  const fuelByVehicle = new Map<string, typeof fuelRecords>();
  for (const record of fuelRecords) {
    const list = fuelByVehicle.get(record.expense.vehicleId) ?? [];
    list.push(record);
    fuelByVehicle.set(record.expense.vehicleId, list);
  }

  const fuelSeriesMap = new Map<
    string,
    { distanceKm: number; fuelUsed: number }
  >();
  let fleetSegmentDistance = 0;
  let fleetSegmentFuel = 0;
  for (const [vehicleId, records] of fuelByVehicle.entries()) {
    const mileage = computeVehicleMileage(
      records.map((record) => ({
        id: record.expense.id,
        vehicleId: record.expense.vehicleId,
        date: record.expense.occurredOn,
        odometerKm: record.expense.odometerKm,
        quantity: record.quantity,
        unit: record.unit,
        fillType: record.fillType,
        fuelType: record.fuelType,
      })),
    );
    for (const segment of mileage.segments) {
      if (segment.endDate < range.from || segment.endDate > range.to) continue;
      fleetSegmentDistance += segment.distanceKm;
      fleetSegmentFuel += segment.fuelUsed;
      const key = format(startOfMonth(segment.endDate), "yyyy-MM");
      const current = fuelSeriesMap.get(key) ?? { distanceKm: 0, fuelUsed: 0 };
      fuelSeriesMap.set(key, {
        distanceKm: current.distanceKm + segment.distanceKm,
        fuelUsed: current.fuelUsed + segment.fuelUsed,
      });
    }
    void vehicleId;
  }

  const monthsList = eachMonthOfInterval({ start: range.from, end: range.to });
  const monthly: ReportMonthPoint[] = monthsList.map((monthStart) => {
    const monthEnd = endOfMonth(monthStart);
    const total = expenses
      .filter(
        (expense) =>
          expense.occurredOn >= monthStart && expense.occurredOn <= monthEnd,
      )
      .reduce((sum, expense) => sum + expense.amountMinor, 0n);
    return {
      label: format(monthStart, "MMM yy"),
      amountMinor: total.toString(),
      amount: Number(total) / 100,
    };
  });

  const fuelSeries: ReportFuelSeries[] = monthsList.map((monthStart) => {
    const key = format(monthStart, "yyyy-MM");
    const data = fuelSeriesMap.get(key) ?? { distanceKm: 0, fuelUsed: 0 };
    return {
      label: format(monthStart, "MMM yy"),
      kmPerLitre: data.fuelUsed > 0 ? data.distanceKm / data.fuelUsed : null,
      distanceKm: data.distanceKm,
      fuelUsed: data.fuelUsed,
    };
  });

  const maintenanceByType = new Map<string, { count: number; amountMinor: bigint }>();
  for (const expense of expenses) {
    if (!expense.maintenanceRecord) continue;
    const type = expense.maintenanceRecord.serviceType;
    const current = maintenanceByType.get(type) ?? { count: 0, amountMinor: 0n };
    maintenanceByType.set(type, {
      count: current.count + 1,
      amountMinor: current.amountMinor + expense.amountMinor,
    });
  }

  const vehicleRows: ReportVehicleRow[] = vehicles.map((vehicle) => {
    const vehicleExpenses = expenses.filter(
      (expense) => expense.vehicleId === vehicle.id,
    );
    const spendMinor = vehicleExpenses.reduce((sum, e) => sum + e.amountMinor, 0n);
    const fuelSpendMinor = vehicleExpenses
      .filter((expense) => expense.category.group === "FUEL")
      .reduce((sum, expense) => sum + expense.amountMinor, 0n);
    const maintenanceSpendMinor = vehicleExpenses
      .filter((expense) => expense.category.group === "MAINTENANCE")
      .reduce((sum, expense) => sum + expense.amountMinor, 0n);
    const vehicleReadings = readings.filter((reading) => reading.vehicleId === vehicle.id);
    const distanceKm = computeRecordedDistance(vehicleReadings, range.from, range.to);
    const records = fuelByVehicle.get(vehicle.id) ?? [];
    const mileage = computeVehicleMileage(
      records.map((record) => ({
        id: record.expense.id,
        vehicleId: vehicle.id,
        date: record.expense.occurredOn,
        odometerKm: record.expense.odometerKm,
        quantity: record.quantity,
        unit: record.unit,
        fillType: record.fillType,
        fuelType: record.fuelType,
      })),
    );
    const segments = mileage.segments.filter(
      (segment) => segment.endDate >= range.from && segment.endDate <= range.to,
    );
    const segmentDistance = segments.reduce((sum, s) => sum + s.distanceKm, 0);
    const segmentFuel = segments.reduce((sum, s) => sum + s.fuelUsed, 0);

    return {
      vehicleId: vehicle.id,
      name: vehicle.name,
      registrationNumber: vehicle.registrationNumber,
      spendMinor: spendMinor.toString(),
      expenseCount: vehicleExpenses.length,
      distanceKm,
      costPerKm: distanceKm > 0 ? Number(spendMinor) / 100 / distanceKm : null,
      fuelSpendMinor: fuelSpendMinor.toString(),
      maintenanceSpendMinor: maintenanceSpendMinor.toString(),
      ownershipCostMinor: (
        (lifetimeMap.get(vehicle.id) ?? 0n) + (vehicle.purchasePriceMinor ?? 0n)
      ).toString(),
      fuelEfficiency: segmentFuel > 0 ? segmentDistance / segmentFuel : null,
    };
  });

  return {
    type,
    preset,
    range: {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      label: range.label,
    },
    currency: settings.baseCurrency,
    distanceUnit: settings.distanceUnit,
    fuelEconomyUnit: settings.fuelEconomyUnit,
    totals: {
      totalMinor: totalMinor.toString(),
      previousMinor: previousMinor.toString(),
      changePct:
        previousMinor > 0n
          ? ((Number(totalMinor) - Number(previousMinor)) / Number(previousMinor)) * 100
          : null,
      expenseCount: expenses.length,
      averageMonthlyMinor: (
        (totalMinor * 100n) / BigInt(Math.max(1, Math.round(months * 100)))
      ).toString(),
      distanceKm: totalDistanceKm,
      costPerKm:
        totalDistanceKm > 0 ? Number(totalMinor) / 100 / totalDistanceKm : null,
      fuelEfficiency:
        fleetSegmentFuel > 0 ? fleetSegmentDistance / fleetSegmentFuel : null,
      vehicles: vehicles.length,
    },
    categories,
    vehicles: vehicleRows,
    monthly,
    fuelSeries,
    maintenanceTypes: [...maintenanceByType.entries()]
      .map(([serviceType, value]) => ({
        serviceType,
        count: value.count,
        amountMinor: value.amountMinor.toString(),
      }))
      .sort((a, b) => Number(BigInt(b.amountMinor) - BigInt(a.amountMinor))),
    includePurchasePrice: true,
  };
}

export async function getReportCsvRows(
  rawParams: Record<string, string | string[] | undefined>,
) {
  const data = await getReportsData(rawParams);
  return data;
}
