import "server-only";
import { prisma } from "@/lib/db";
import { getPeriodRange } from "@/lib/dates";
import { computeVehicleMileage } from "@/lib/calculations/mileage";
import { getSettings } from "@/lib/server/settings";
import type { PeriodPreset } from "@/lib/dates";

export type FuelRow = {
  expenseId: string;
  vehicleId: string;
  vehicleName: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  quantity: number;
  unit: string;
  unitPriceMinor: string | null;
  fillType: string;
  fuelType: string;
  odometerKm: number | null;
  vendor: string | null;
  efficiencyKmPerLitre: number | null;
  segmentDistanceKm: number | null;
  segmentFuel: number | null;
  hasReceipt: boolean;
};

export type FuelVehicleSummary = {
  vehicleId: string;
  vehicleName: string;
  entries: number;
  spendMinor: string;
  fuelUsed: number;
  segmentDistanceKm: number;
  kmPerLitre: number | null;
  isEv: boolean;
  kwhPer100Km: number | null;
  needsMoreData: boolean;
};

export type FuelOverview = {
  rows: FuelRow[];
  summaries: FuelVehicleSummary[];
  totals: {
    spendMinor: string;
    entries: number;
    litres: number;
    distanceKm: number;
    kmPerLitre: number | null;
    avgPricePerUnitMinor: string | null;
  };
  currency: string;
  distanceUnit: "KM" | "MI";
  fuelEconomyUnit: "KM_PER_LITRE" | "LITRES_PER_100KM";
  rangeLabel: string;
};

export async function getFuelOverview({
  vehicleId,
  range = "ALL_TIME",
  from,
  to,
}: {
  vehicleId?: string;
  range?: string;
  from?: string;
  to?: string;
}): Promise<FuelOverview> {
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

  const vehicles = await prisma.vehicle.findMany({
    where: { isArchived: false, ...(vehicleId ? { id: vehicleId } : {}) },
    select: { id: true, name: true, fuelType: true },
    orderBy: { createdAt: "asc" },
  });
  const vehicleIds = vehicles.map((vehicle) => vehicle.id);
  const vehicleNames = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle.name]));

  const fuelRecords = await prisma.fuelRecord.findMany({
    where: {
      expense: {
        vehicleId: { in: vehicleIds },
        occurredOn: { lte: period.to },
      },
    },
    select: {
      quantity: true,
      unit: true,
      fillType: true,
      fuelType: true,
      unitPriceMinor: true,
      expense: {
        select: {
          id: true,
          vehicleId: true,
          occurredOn: true,
          amountMinor: true,
          currency: true,
          odometerKm: true,
          vendor: true,
          _count: { select: { attachments: true } },
        },
      },
    },
  });

  const entriesByVehicle = new Map<string, typeof fuelRecords>();
  for (const record of fuelRecords) {
    const list = entriesByVehicle.get(record.expense.vehicleId) ?? [];
    list.push(record);
    entriesByVehicle.set(record.expense.vehicleId, list);
  }

  const segmentByEndEntry = new Map<
    string,
    { distanceKm: number; fuelUsed: number; kmPerLitre: number }
  >();
  const mileageByVehicle = new Map<
    string,
    ReturnType<typeof computeVehicleMileage>
  >();

  for (const [id, records] of entriesByVehicle.entries()) {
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
    mileageByVehicle.set(id, mileage);
    for (const segment of mileage.segments) {
      segmentByEndEntry.set(segment.endEntryId, segment);
    }
  }

  const rows: FuelRow[] = fuelRecords
    .map((record) => {
      const segment = segmentByEndEntry.get(record.expense.id);
      return {
        expenseId: record.expense.id,
        vehicleId: record.expense.vehicleId,
        vehicleName: vehicleNames.get(record.expense.vehicleId) ?? "Vehicle",
        occurredOn: record.expense.occurredOn.toISOString(),
        amountMinor: record.expense.amountMinor.toString(),
        currency: record.expense.currency,
        quantity: record.quantity,
        unit: record.unit,
        unitPriceMinor: record.unitPriceMinor?.toString() ?? null,
        fillType: record.fillType,
        fuelType: record.fuelType,
        odometerKm: record.expense.odometerKm,
        vendor: record.expense.vendor,
        efficiencyKmPerLitre: segment?.kmPerLitre ?? null,
        segmentDistanceKm: segment?.distanceKm ?? null,
        segmentFuel: segment?.fuelUsed ?? null,
        hasReceipt: record.expense._count.attachments > 0,
      };
    })
    .filter(
      (row) =>
        new Date(row.occurredOn) >= period.from &&
        new Date(row.occurredOn) <= period.to,
    )
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));

  const summaries: FuelVehicleSummary[] = vehicles.map((vehicle) => {
    const mileage = mileageByVehicle.get(vehicle.id) ?? null;
    const vehicleRows = rows.filter((row) => row.vehicleId === vehicle.id);
    const segmentsInPeriod = mileage
      ? mileage.segments.filter(
          (segment) => segment.endDate >= period.from && segment.endDate <= period.to,
        )
      : [];
    const distance = segmentsInPeriod.reduce((sum, s) => sum + s.distanceKm, 0);
    const fuel = segmentsInPeriod.reduce((sum, s) => sum + s.fuelUsed, 0);
    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      entries: vehicleRows.length,
      spendMinor: vehicleRows
        .reduce((sum, row) => sum + BigInt(row.amountMinor), 0n)
        .toString(),
      fuelUsed: vehicleRows.reduce((sum, row) => sum + row.quantity, 0),
      segmentDistanceKm: distance,
      kmPerLitre: fuel > 0 ? distance / fuel : null,
      isEv: vehicle.fuelType === "ELECTRIC",
      kwhPer100Km: vehicle.fuelType === "ELECTRIC" ? mileage?.kwhPer100Km ?? null : null,
      needsMoreData: segmentsInPeriod.length === 0,
    };
  });

  const allSegments = [...mileageByVehicle.values()].flatMap((mileage) =>
    mileage.segments.filter(
      (segment) => segment.endDate >= period.from && segment.endDate <= period.to,
    ),
  );
  const totalSegmentDistance = allSegments.reduce((sum, s) => sum + s.distanceKm, 0);
  const totalSegmentFuel = allSegments.reduce((sum, s) => sum + s.fuelUsed, 0);
  const totalSpend = rows.reduce((sum, row) => sum + BigInt(row.amountMinor), 0n);
  const totalQuantity = rows.reduce((sum, row) => sum + row.quantity, 0);

  return {
    rows,
    summaries: summaries.filter((summary) => summary.entries > 0 || vehicleId),
    totals: {
      spendMinor: totalSpend.toString(),
      entries: rows.length,
      litres: totalQuantity,
      distanceKm: totalSegmentDistance,
      kmPerLitre: totalSegmentFuel > 0 ? totalSegmentDistance / totalSegmentFuel : null,
      avgPricePerUnitMinor:
        totalQuantity > 0
          ? BigInt(Math.round(Number(totalSpend) / totalQuantity)).toString()
          : null,
    },
    currency: settings.baseCurrency,
    distanceUnit: settings.distanceUnit,
    fuelEconomyUnit: settings.fuelEconomyUnit,
    rangeLabel: period.label,
  };
}

export type FuelDetail = {
  expenseId: string;
  vehicleId: string;
  vehicleName: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  quantity: number;
  unit: string;
  unitPriceMinor: string | null;
  fillType: string;
  fuelType: string;
  odometerKm: number | null;
  vendor: string | null;
  paymentMethod: string | null;
  notes: string | null;
  subcategoryId: string | null;
  attachments: Array<{ id: string; url: string; originalName: string }>;
};

export async function getFuelDetail(expenseId: string): Promise<FuelDetail | null> {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      vehicle: { select: { id: true, name: true } },
      fuelRecord: true,
      attachments: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!expense?.fuelRecord) return null;

  return {
    expenseId: expense.id,
    vehicleId: expense.vehicleId,
    vehicleName: expense.vehicle.name,
    occurredOn: expense.occurredOn.toISOString(),
    amountMinor: expense.amountMinor.toString(),
    currency: expense.currency,
    quantity: expense.fuelRecord.quantity,
    unit: expense.fuelRecord.unit,
    unitPriceMinor: expense.fuelRecord.unitPriceMinor?.toString() ?? null,
    fillType: expense.fuelRecord.fillType,
    fuelType: expense.fuelRecord.fuelType,
    odometerKm: expense.odometerKm,
    vendor: expense.vendor,
    paymentMethod: expense.paymentMethod,
    notes: expense.notes,
    subcategoryId: expense.subcategoryId,
    attachments: expense.attachments.map((attachment) => ({
      id: attachment.id,
      url: `/api/attachments/${attachment.id}`,
      originalName: attachment.originalName,
    })),
  };
}
