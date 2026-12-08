import { formatDateOnly } from "@/lib/dates";
import { minorToDecimalString } from "@/lib/money";
import { MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import { getReportsData } from "@/features/reports/queries";

export const dynamic = "force-dynamic";

function cell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const raw: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    raw[key] = value;
  });
  const data = await getReportsData(raw);

  const lines: string[] = [];
  lines.push(
    [
      "Report",
      data.type,
      "Range",
      formatDateOnly(data.range.from, "yyyy-MM-dd"),
      "to",
      formatDateOnly(data.range.to, "yyyy-MM-dd"),
    ]
      .map(cell)
      .join(","),
  );
  lines.push("");

  if (data.type === "category-wise" || data.type === "overview") {
    lines.push(["Category", "Amount", "Currency", "Share %"].map(cell).join(","));
    for (const slice of data.categories) {
      lines.push(
        [
          slice.name,
          minorToDecimalString(slice.amountMinor, data.currency),
          data.currency,
          slice.percent.toFixed(2),
        ]
          .map(cell)
          .join(","),
      );
    }
  }

  if (data.type === "vehicle-wise") {
    lines.push("");
    lines.push(
      [
        "Vehicle",
        "Registration",
        "Spend",
        "Distance km",
        "Cost per km",
        "Fuel spend",
        "Maintenance spend",
        "Ownership cost",
        "Currency",
      ]
        .map(cell)
        .join(","),
    );
    for (const vehicle of data.vehicles) {
      lines.push(
        [
          vehicle.name,
          vehicle.registrationNumber ?? "",
          minorToDecimalString(vehicle.spendMinor, data.currency),
          vehicle.distanceKm.toFixed(0),
          vehicle.costPerKm !== null ? vehicle.costPerKm.toFixed(2) : "",
          minorToDecimalString(vehicle.fuelSpendMinor, data.currency),
          minorToDecimalString(vehicle.maintenanceSpendMinor, data.currency),
          minorToDecimalString(vehicle.ownershipCostMinor, data.currency),
          data.currency,
        ]
          .map(cell)
          .join(","),
      );
    }
  }

  if (data.type === "fuel") {
    lines.push(["Month", "Distance km", "Fuel used", "km/L"].map(cell).join(","));
    for (const row of data.fuelSeries) {
      lines.push(
        [
          row.label,
          row.distanceKm.toFixed(0),
          row.fuelUsed.toFixed(2),
          row.kmPerLitre !== null ? row.kmPerLitre.toFixed(2) : "",
        ]
          .map(cell)
          .join(","),
      );
    }
  }

  if (data.type === "maintenance") {
    lines.push(["Service type", "Visits", "Amount", "Currency"].map(cell).join(","));
    for (const row of data.maintenanceTypes) {
      lines.push(
        [
          MAINTENANCE_TYPE_LABELS[row.serviceType] ?? row.serviceType,
          row.count,
          minorToDecimalString(row.amountMinor, data.currency),
          data.currency,
        ]
          .map(cell)
          .join(","),
      );
    }
  }

  if (data.type === "overview") {
    lines.push("");
    lines.push(["Month", "Spend", "Currency"].map(cell).join(","));
    for (const row of data.monthly) {
      lines.push(
        [
          row.label,
          minorToDecimalString(row.amountMinor, data.currency),
          data.currency,
        ]
          .map(cell)
          .join(","),
      );
    }
  }

  const body = "\uFEFF" + lines.join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="report-${data.type}-${formatDateOnly(
        new Date(),
        "yyyyMMdd",
      )}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
