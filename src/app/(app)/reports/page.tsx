import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Download, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { formatDateOnly, PERIOD_PRESETS } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatDistance, formatFuelEconomy } from "@/lib/units";
import { MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import {
  getReportsData,
  REPORT_TYPES,
  type ReportType,
} from "@/features/reports/queries";
import { MonthlyBars, FuelLine } from "@/features/reports/components/report-charts";
import { PrintReportButton } from "@/features/reports/components/print-button";

export const metadata = { title: "Reports & Analytics" };

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
        {label}
      </p>
      <p className="numeric mt-1 text-lg font-semibold text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-slate-soft">{hint}</p> : null}
    </div>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const data = await getReportsData(params);
  const vehicles = await getActiveVehicleOptions();

  const pick = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : "";
  const vehicleId = pick("vehicleId");

  function reportHref(type: ReportType) {
    const search = new URLSearchParams();
    search.set("type", type);
    if (params.range) search.set("range", String(params.range));
    if (params.from) search.set("from", String(params.from));
    if (params.to) search.set("to", String(params.to));
    if (vehicleId) search.set("vehicleId", vehicleId);
    return `/reports?${search.toString()}`;
  }

  const exportParams = new URLSearchParams();
  exportParams.set("type", data.type);
  exportParams.set("range", String(params.range ?? "THIS_YEAR"));
  if (params.from) exportParams.set("from", String(params.from));
  if (params.to) exportParams.set("to", String(params.to));
  if (vehicleId) exportParams.set("vehicleId", vehicleId);

  const change = data.totals.changePct;

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          eyebrow="Reports"
          title="Reports & analytics"
          description="Costs, distance, mileage and ownership cost — built from the same ledger and always consistent."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="gap-1.5 bg-white">
                <a href={`/api/reports/export?${exportParams.toString()}`} download>
                  <Download className="size-4" /> Export CSV
                </a>
              </Button>
              <PrintReportButton />
            </div>
          }
        />
      </div>

      <div className="hidden print:block">
        <h1 className="text-xl font-semibold text-ink">{data.range.label} report</h1>
        <p className="mt-1 text-xs text-slate-soft">
          {formatDateOnly(data.range.from)} to {formatDateOnly(data.range.to)} ·{" "}
          {REPORT_TYPES.find((item) => item.value === data.type)?.label} · Generated{" "}
          {formatDateOnly(new Date())}
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-line print:hidden">
        {REPORT_TYPES.map((item) => (
          <Link
            key={item.value}
            href={reportHref(item.value)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              data.type === item.value
                ? "bg-brand text-white"
                : "text-slate-soft hover:bg-mint-50 hover:text-brand"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <form
        method="get"
        className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-line sm:flex-row sm:items-end print:hidden"
      >
        <input type="hidden" name="type" value={data.type} />
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Period
          </span>
          <select
            name="range"
            defaultValue={String(params.range ?? "THIS_YEAR")}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-ink sm:w-44"
          >
            <option value="ALL_TIME">All time</option>
            {PERIOD_PRESETS.filter((preset) => preset.value !== "ALL_TIME").map((preset) => (
              <option key={preset.value} value={preset.value}>
                {preset.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Vehicle
          </span>
          <select
            name="vehicleId"
            defaultValue={vehicleId}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-ink sm:w-48"
          >
            <option value="">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" className="h-9 bg-brand text-white hover:bg-brand-deep">
          Apply
        </Button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-mint-100 p-4 ring-1 ring-mint-200/60">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            Total spend
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {formatMoney(BigInt(data.totals.totalMinor), data.currency, {
              compact: BigInt(data.totals.totalMinor) > 9_999_999_00n,
            })}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-brand/70">
            {change === null ? (
              "No previous period data"
            ) : (
              <>
                {change >= 0 ? (
                  <ArrowUpRight className="size-3" />
                ) : (
                  <ArrowDownRight className="size-3" />
                )}
                {Math.abs(change).toFixed(1)}% vs previous range
              </>
            )}
          </p>
        </div>
        <Stat
          label="Average monthly"
          value={formatMoney(BigInt(data.totals.averageMonthlyMinor), data.currency, {
            compact: true,
          })}
          hint={`${data.totals.expenseCount} records`}
        />
        <Stat
          label="Distance"
          value={formatDistance(data.totals.distanceKm, data.distanceUnit)}
          hint={
            data.totals.costPerKm
              ? `Cost/km ${formatMoney(
                  BigInt(Math.round(data.totals.costPerKm * 100)),
                  data.currency,
                  { decimals: true },
                )}`
              : "Needs odometer readings"
          }
        />
        <Stat
          label="Fuel efficiency"
          value={
            data.totals.fuelEfficiency
              ? formatFuelEconomy(data.totals.fuelEfficiency, data.fuelEconomyUnit)
              : "—"
          }
          hint={data.totals.fuelEfficiency ? "Full-tank segments" : "Needs two full tanks"}
        />
      </div>

      {data.type === "overview" ? (
        <div className="grid gap-5 xl:grid-cols-12">
          <SectionCard
            className="xl:col-span-8"
            title="Monthly spending"
            description="Total recorded expenses per calendar month."
          >
            <MonthlyBars points={data.monthly} currency={data.currency} />
          </SectionCard>
          <SectionCard
            className="xl:col-span-4"
            title="Category split"
            description="Share of spend by expense group."
          >
            {data.categories.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-8 text-center text-xs text-slate-soft">
                No expenses in this range.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.categories.map((slice) => (
                  <li key={slice.group} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-soft">{slice.name}</span>
                      <span className="numeric font-medium text-ink">
                        {formatMoney(BigInt(slice.amountMinor), data.currency, {
                          compact: true,
                        })}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-brand/70"
                        style={{ width: `${Math.max(slice.percent, 2)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      ) : null}

      {data.type === "category-wise" ? (
        <SectionCard
          title="Category-wise spending"
          description="Every expense group in the selected range."
        >
          {data.categories.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-8 text-center text-xs text-slate-soft">
              No expenses in this range.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] uppercase tracking-wide text-slate-soft">
                    <th className="pb-2 pr-3 font-semibold">Category</th>
                    <th className="pb-2 pr-3 text-right font-semibold">Amount</th>
                    <th className="pb-2 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {data.categories.map((slice) => (
                    <tr key={slice.group}>
                      <td className="py-2.5 pr-3 text-ink">{slice.name}</td>
                      <td className="numeric py-2.5 pr-3 text-right font-semibold text-ink">
                        {formatMoney(BigInt(slice.amountMinor), data.currency)}
                      </td>
                      <td className="numeric py-2.5 text-right text-slate-soft">
                        {slice.percent.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      ) : null}

      {data.type === "vehicle-wise" ? (
        <SectionCard
          title="Vehicle-wise cost"
          description="Ownership cost includes the purchase price and is shown separately from running spend."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[10px] uppercase tracking-wide text-slate-soft">
                  <th className="pb-2 pr-3 font-semibold">Vehicle</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Spend</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Distance</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Cost / km</th>
                  <th className="pb-2 pr-3 text-right font-semibold">Efficiency</th>
                  <th className="pb-2 text-right font-semibold">Ownership cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {data.vehicles.map((vehicle) => (
                  <tr key={vehicle.vehicleId}>
                    <td className="py-2.5 pr-3">
                      <Link href={`/vehicles/${vehicle.vehicleId}`} className="font-medium text-ink hover:text-brand">
                        {vehicle.name}
                      </Link>
                      <p className="text-[11px] text-slate-soft">
                        {vehicle.registrationNumber || `${vehicle.expenseCount} records`}
                      </p>
                    </td>
                    <td className="numeric py-2.5 pr-3 text-right text-ink">
                      {formatMoney(BigInt(vehicle.spendMinor), data.currency)}
                    </td>
                    <td className="numeric py-2.5 pr-3 text-right text-slate-soft">
                      {formatDistance(vehicle.distanceKm, data.distanceUnit)}
                    </td>
                    <td className="numeric py-2.5 pr-3 text-right text-slate-soft">
                      {vehicle.costPerKm
                        ? formatMoney(
                            BigInt(Math.round(vehicle.costPerKm * 100)),
                            data.currency,
                            { decimals: true },
                          )
                        : "—"}
                    </td>
                    <td className="numeric py-2.5 pr-3 text-right text-slate-soft">
                      {vehicle.fuelEfficiency
                        ? formatFuelEconomy(vehicle.fuelEfficiency, data.fuelEconomyUnit)
                        : "—"}
                    </td>
                    <td className="numeric py-2.5 text-right text-slate-soft">
                      {formatMoney(BigInt(vehicle.ownershipCostMinor), data.currency, {
                        compact: true,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-slate-soft">
            Purchase price is part of ownership cost but is never counted as an expense.
            Cost per km uses running spend only.
          </p>
        </SectionCard>
      ) : null}

      {data.type === "fuel" ? (
        <div className="grid gap-5 xl:grid-cols-12">
          <SectionCard
            className="xl:col-span-7"
            title="Efficiency trend"
            description="Full-tank segments grouped by the month they ended."
          >
            <FuelLine points={data.fuelSeries} unit={data.fuelEconomyUnit} />
          </SectionCard>
          <SectionCard
            className="xl:col-span-5"
            title="Monthly fuel used"
            description="Litres counted in completed full-tank segments."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[10px] uppercase tracking-wide text-slate-soft">
                    <th className="pb-2 pr-3 font-semibold">Month</th>
                    <th className="pb-2 pr-3 text-right font-semibold">Distance</th>
                    <th className="pb-2 pr-3 text-right font-semibold">Fuel</th>
                    <th className="pb-2 text-right font-semibold">Efficiency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {data.fuelSeries.map((row) => (
                    <tr key={row.label}>
                      <td className="py-2 pr-3 text-xs text-ink">{row.label}</td>
                      <td className="numeric py-2 pr-3 text-right text-xs text-slate-soft">
                        {row.distanceKm > 0
                          ? formatDistance(row.distanceKm, data.distanceUnit)
                          : "—"}
                      </td>
                      <td className="numeric py-2 pr-3 text-right text-xs text-slate-soft">
                        {row.fuelUsed > 0 ? `${row.fuelUsed.toFixed(1)} L` : "—"}
                      </td>
                      <td className="numeric py-2 text-right text-xs text-slate-soft">
                        {row.kmPerLitre
                          ? formatFuelEconomy(row.kmPerLitre, data.fuelEconomyUnit)
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      ) : null}

      {data.type === "maintenance" ? (
        <SectionCard
          title="Maintenance by service type"
          description="Spend and visit count for each recorded service type."
        >
          {data.maintenanceTypes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-8 text-center text-xs text-slate-soft">
              No maintenance records in this range.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.maintenanceTypes.map((row) => {
                const total = Number(data.totals.totalMinor) || 1;
                return (
                  <li key={row.serviceType} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-soft">
                        {MAINTENANCE_TYPE_LABELS[row.serviceType] ?? row.serviceType} ·{" "}
                        {row.count} visit{row.count === 1 ? "" : "s"}
                      </span>
                      <span className="numeric font-medium text-ink">
                        {formatMoney(BigInt(row.amountMinor), data.currency)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-brand/70"
                        style={{
                          width: `${Math.max(
                            (Number(row.amountMinor) / total) * 100,
                            2,
                          )}%`,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      ) : null}

      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 text-xs text-slate-soft ring-1 ring-line">
        <p className="flex items-center gap-2">
          <TrendingUp className="size-4 text-brand" />
          Reports use the same records as the dashboard, so numbers always agree.
        </p>
        <Link href="/expenses" className="shrink-0 underline-offset-2 hover:text-brand hover:underline print:hidden">
          Browse expenses
        </Link>
      </div>
    </div>
  );
}
