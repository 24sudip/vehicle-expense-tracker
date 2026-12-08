import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { getPeriodRange, type PeriodPreset } from "@/lib/dates";
import { PAGE_SIZE_OPTIONS } from "@/lib/constants";

export type ExpenseListFilters = {
  q?: string;
  vehicleId?: string;
  categoryId?: string;
  group?: string;
  range?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: string;
  perPage?: string;
};

export type ExpenseListItem = {
  id: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  description: string | null;
  vendor: string | null;
  odometerKm: number | null;
  categoryId: string;
  categoryName: string;
  categoryGroup: string;
  vehicleId: string;
  vehicleName: string;
  kind: "general" | "fuel" | "maintenance";
  hasReceipt: boolean;
};

export type ExpenseListResult = {
  items: ExpenseListItem[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
  totalMinor: string;
  rangeLabel: string;
};

export function parseExpenseFilters(
  raw: Record<string, string | string[] | undefined>,
): ExpenseListFilters {
  const pick = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    q: pick("q"),
    vehicleId: pick("vehicleId"),
    categoryId: pick("categoryId"),
    group: pick("group"),
    range: pick("range"),
    from: pick("from"),
    to: pick("to"),
    sort: pick("sort"),
    page: pick("page"),
    perPage: pick("perPage"),
  };
}

const SORT_MAP: Record<
  string,
  Prisma.ExpenseOrderByWithRelationInput[]
> = {
  date_desc: [{ occurredOn: "desc" }, { createdAt: "desc" }],
  date_asc: [{ occurredOn: "asc" }, { createdAt: "asc" }],
  amount_desc: [{ amountMinor: "desc" }],
  amount_asc: [{ amountMinor: "asc" }],
  vehicle_asc: [{ vehicle: { name: "asc" } }, { occurredOn: "desc" }],
};

export function buildExpenseWhere(
  filters: ExpenseListFilters,
): { where: Prisma.ExpenseWhereInput; rangeLabel: string } {
  const preset: PeriodPreset =
    filters.range === "THIS_MONTH" ||
    filters.range === "LAST_MONTH" ||
    filters.range === "LAST_3_MONTHS" ||
    filters.range === "LAST_6_MONTHS" ||
    filters.range === "THIS_YEAR" ||
    filters.range === "LAST_YEAR" ||
    filters.range === "CUSTOM" ||
    filters.range === "ALL_TIME"
      ? filters.range
      : "ALL_TIME";

  const range = getPeriodRange(preset, undefined, filters.from, filters.to);
  const term = filters.q?.trim().slice(0, 80) ?? "";

  const where: Prisma.ExpenseWhereInput = {
    occurredOn: { gte: range.from, lte: range.to },
    ...(filters.vehicleId ? { vehicleId: filters.vehicleId } : {}),
    ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
    ...(filters.group
      ? { category: { group: filters.group as never } }
      : {}),
    ...(term
      ? {
          OR: [
            { description: { contains: term } },
            { vendor: { contains: term } },
            { notes: { contains: term } },
            { vehicle: { name: { contains: term } } },
            { category: { name: { contains: term } } },
          ],
        }
      : {}),
  };

  return { where, rangeLabel: range.label };
}

export async function getExpensesList(
  filters: ExpenseListFilters,
): Promise<ExpenseListResult> {
  const { where, rangeLabel } = buildExpenseWhere(filters);
  const sort = SORT_MAP[filters.sort ?? "date_desc"] ?? SORT_MAP.date_desc;
  const perPage = PAGE_SIZE_OPTIONS.includes(Number(filters.perPage))
    ? Number(filters.perPage)
    : 20;
  const requestedPage = Math.max(1, Number(filters.page) || 1);

  const [total, totalAggregate] = await Promise.all([
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ where, _sum: { amountMinor: true } }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(requestedPage, pageCount);

  const rows = await prisma.expense.findMany({
    where,
    orderBy: sort,
    skip: (page - 1) * perPage,
    take: perPage,
    select: {
      id: true,
      occurredOn: true,
      amountMinor: true,
      currency: true,
      description: true,
      vendor: true,
      odometerKm: true,
      categoryId: true,
      category: { select: { name: true, group: true } },
      vehicleId: true,
      vehicle: { select: { name: true } },
      fuelRecord: { select: { id: true } },
      maintenanceRecord: { select: { id: true } },
      _count: { select: { attachments: true } },
    },
  });

  return {
    items: rows.map((row) => ({
      id: row.id,
      occurredOn: row.occurredOn.toISOString(),
      amountMinor: row.amountMinor.toString(),
      currency: row.currency,
      description: row.description,
      vendor: row.vendor,
      odometerKm: row.odometerKm,
      categoryId: row.categoryId,
      categoryName: row.category.name,
      categoryGroup: row.category.group,
      vehicleId: row.vehicleId,
      vehicleName: row.vehicle.name,
      kind: row.fuelRecord
        ? "fuel"
        : row.maintenanceRecord
          ? "maintenance"
          : "general",
      hasReceipt: row._count.attachments > 0,
    })),
    total,
    page,
    perPage,
    pageCount,
    totalMinor: (totalAggregate._sum.amountMinor ?? 0n).toString(),
    rangeLabel,
  };
}

export type ExpenseDetail = {
  id: string;
  occurredOn: string;
  amountMinor: string;
  currency: string;
  description: string | null;
  notes: string | null;
  tags: string | null;
  vendor: string | null;
  paymentMethod: string | null;
  odometerKm: number | null;
  isRecurring: boolean;
  categoryId: string;
  categoryName: string;
  categoryGroup: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  vehicleId: string;
  vehicleName: string;
  kind: "general" | "fuel" | "maintenance";
  fuel: {
    quantity: number;
    unit: string;
    fillType: string;
    fuelType: string;
    unitPriceMinor: string | null;
    efficiency: number | null;
  } | null;
  maintenance: {
    serviceType: string;
    technician: string | null;
    partsReplaced: string | null;
    warrantyUntil: string | null;
    nextServiceDate: string | null;
    nextServiceOdometerKm: number | null;
  } | null;
  attachments: Array<{
    id: string;
    url: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
  }>;
};

export async function getExpenseDetail(
  expenseId: string,
): Promise<ExpenseDetail | null> {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      category: true,
      subcategory: true,
      vehicle: true,
      attachments: { orderBy: { createdAt: "asc" } },
      fuelRecord: true,
      maintenanceRecord: true,
    },
  });
  if (!expense) return null;

  return {
    id: expense.id,
    occurredOn: expense.occurredOn.toISOString(),
    amountMinor: expense.amountMinor.toString(),
    currency: expense.currency,
    description: expense.description,
    notes: expense.notes,
    tags: expense.tags,
    vendor: expense.vendor,
    paymentMethod: expense.paymentMethod,
    odometerKm: expense.odometerKm,
    isRecurring: expense.isRecurring,
    categoryId: expense.categoryId,
    categoryName: expense.category.name,
    categoryGroup: expense.category.group,
    subcategoryId: expense.subcategoryId,
    subcategoryName: expense.subcategory?.name ?? null,
    vehicleId: expense.vehicleId,
    vehicleName: expense.vehicle.name,
    kind: expense.fuelRecord
      ? "fuel"
      : expense.maintenanceRecord
        ? "maintenance"
        : "general",
    fuel: expense.fuelRecord
      ? {
          quantity: expense.fuelRecord.quantity,
          unit: expense.fuelRecord.unit,
          fillType: expense.fuelRecord.fillType,
          fuelType: expense.fuelRecord.fuelType,
          unitPriceMinor: expense.fuelRecord.unitPriceMinor?.toString() ?? null,
          efficiency: null,
        }
      : null,
    maintenance: expense.maintenanceRecord
      ? {
          serviceType: expense.maintenanceRecord.serviceType,
          technician: expense.maintenanceRecord.technician,
          partsReplaced: expense.maintenanceRecord.partsReplaced,
          warrantyUntil: expense.maintenanceRecord.warrantyUntil?.toISOString() ?? null,
          nextServiceDate: expense.maintenanceRecord.nextServiceDate?.toISOString() ?? null,
          nextServiceOdometerKm: expense.maintenanceRecord.nextServiceOdometerKm,
        }
      : null,
    attachments: expense.attachments.map((attachment) => ({
      id: attachment.id,
      url: `/api/attachments/${attachment.id}`,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
    })),
  };
}


