import { prisma } from "@/lib/db";
import { formatDateOnly } from "@/lib/dates";
import { minorToDecimalString } from "@/lib/money";
import {
  buildExpenseWhere,
  parseExpenseFilters,
} from "@/features/expenses/queries";
import {
  EXPENSE_GROUP_LABELS,
  FILL_TYPE_LABELS,
  MAINTENANCE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    raw[key] = value;
  });
  const filters = parseExpenseFilters(raw);
  const { where } = buildExpenseWhere(filters);

  const rows = await prisma.expense.findMany({
    where,
    orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
    select: {
      occurredOn: true,
      amountMinor: true,
      currency: true,
      description: true,
      vendor: true,
      odometerKm: true,
      notes: true,
      tags: true,
      paymentMethod: true,
      isRecurring: true,
      category: { select: { name: true, group: true } },
      subcategory: { select: { name: true } },
      vehicle: { select: { name: true, registrationNumber: true } },
      fuelRecord: {
        select: { quantity: true, unit: true, fillType: true, unitPriceMinor: true },
      },
      maintenanceRecord: {
        select: { serviceType: true, technician: true, partsReplaced: true },
      },
    },
  });

  const header = [
    "Date",
    "Vehicle",
    "Registration",
    "Category",
    "Group",
    "Subcategory",
    "Description",
    "Vendor",
    "Amount",
    "Currency",
    "Payment method",
    "Odometer (km)",
    "Tags",
    "Recurring",
    "Fuel quantity",
    "Fuel unit",
    "Fill type",
    "Fuel unit price",
    "Service type",
    "Technician",
    "Parts replaced",
    "Notes",
  ];

  const lines = [header.map(csvCell).join(",")];

  for (const row of rows) {
    lines.push(
      [
        formatDateOnly(row.occurredOn, "yyyy-MM-dd"),
        row.vehicle.name,
        row.vehicle.registrationNumber ?? "",
        row.category.name,
        EXPENSE_GROUP_LABELS[row.category.group] ?? row.category.group,
        row.subcategory?.name ?? "",
        row.description ?? "",
        row.vendor ?? "",
        minorToDecimalString(row.amountMinor, row.currency),
        row.currency,
        row.paymentMethod
          ? PAYMENT_METHOD_LABELS[row.paymentMethod] ?? row.paymentMethod
          : "",
        row.odometerKm !== null ? Math.round(row.odometerKm).toString() : "",
        row.tags ?? "",
        row.isRecurring ? "Yes" : "No",
        row.fuelRecord?.quantity ?? "",
        row.fuelRecord?.unit ?? "",
        row.fuelRecord?.fillType ? FILL_TYPE_LABELS[row.fuelRecord.fillType] ?? "" : "",
        row.fuelRecord?.unitPriceMinor
          ? minorToDecimalString(row.fuelRecord.unitPriceMinor, row.currency)
          : "",
        row.maintenanceRecord?.serviceType
          ? MAINTENANCE_TYPE_LABELS[row.maintenanceRecord.serviceType] ??
            row.maintenanceRecord.serviceType
          : "",
        row.maintenanceRecord?.technician ?? "",
        row.maintenanceRecord?.partsReplaced ?? "",
        row.notes ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }

  const body = "\uFEFF" + lines.join("\r\n");
  const filename = `expenses-${formatDateOnly(new Date(), "yyyyMMdd")}.csv`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
