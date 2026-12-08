import Link from "next/link";
import {
  Fuel,
  Gauge,
  Info,
  Plus,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly, PERIOD_PRESETS } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import {
  formatDistance,
  formatFuelEconomy,
  formatEvEfficiency,
  formatOdometer,
  FUEL_UNIT_LABELS,
} from "@/lib/units";
import { FILL_TYPE_LABELS, FUEL_TYPE_LABELS } from "@/lib/constants";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import { getFuelOverview } from "@/features/fuel/queries";

export const metadata = { title: "Fuel & Mileage" };

export default async function FuelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const vehicleId = typeof params.vehicleId === "string" ? params.vehicleId : undefined;
  const range = typeof params.range === "string" ? params.range : "ALL_TIME";

  const [overview, vehicles] = await Promise.all([
    getFuelOverview({ vehicleId, range }),
    getActiveVehicleOptions(),
  ]);

  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);
  const isEvFleet =
    selectedVehicle?.fuelType === "ELECTRIC" ||
    overview.summaries.every((summary) => summary.isEv);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Fuel & Mileage"
        title="Fuel & mileage"
        description="Track every fill-up. Efficiency is calculated only between full tanks and shown in your preferred unit."
        actions={
          <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
            <Link href="/fuel/new">
              <Plus className="size-4" /> Log fuel
            </Link>
          </Button>
        }
      />

      <form
        method="get"
        className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-line sm:flex-row sm:items-end"
      >
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Vehicle
          </span>
          <select
            name="vehicleId"
            defaultValue={vehicleId ?? ""}
            className="h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm text-ink sm:w-52"
          >
            <option value="">All vehicles</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Period
          </span>
          <select
            name="range"
            defaultValue={range}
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
        <Button type="submit" size="sm" className="h-9 bg-brand text-white hover:bg-brand-deep">
          Apply
        </Button>
        {vehicleId || range !== "ALL_TIME" ? (
          <Link href="/fuel" className="text-xs text-slate-soft underline-offset-2 hover:underline">
            Clear
          </Link>
        ) : null}
      </form>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-mint-100 p-4 ring-1 ring-mint-200/60">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            <Wallet className="size-3.5" /> Fuel spend
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {formatMoney(BigInt(overview.totals.spendMinor), overview.currency, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-brand/70">{overview.rangeLabel}</p>
        </div>
        <div className="rounded-2xl bg-sky-100 p-4 ring-1 ring-[#CBE4F6]">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            <Gauge className="size-3.5" /> Distance tracked
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {formatDistance(overview.totals.distanceKm, overview.distanceUnit)}
          </p>
          <p className="mt-0.5 text-[11px] text-brand/70">Full-tank segments</p>
        </div>
        <div className="rounded-2xl bg-lavender-100 p-4 ring-1 ring-[#DFCFF7]">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            <TrendingUp className="size-3.5" /> Efficiency
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {isEvFleet
              ? overview.summaries.find((summary) => summary.isEv)?.kwhPer100Km
                ? formatEvEfficiency(
                    overview.summaries.find((summary) => summary.isEv)?.kwhPer100Km ?? null,
                  )
                : "—"
              : formatFuelEconomy(overview.totals.kmPerLitre, overview.fuelEconomyUnit)}
          </p>
          <p className="mt-0.5 text-[11px] text-brand/70">
            {overview.totals.kmPerLitre ? "Weighted across vehicles" : "Needs two full tanks"}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            <Fuel className="size-3.5" /> Average price
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {overview.totals.avgPricePerUnitMinor
              ? formatMoney(BigInt(overview.totals.avgPricePerUnitMinor), overview.currency, {
                  decimals: true,
                })
              : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-soft">
            {overview.totals.entries} fill-up{overview.totals.entries === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {overview.summaries.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {overview.summaries.map((summary) => (
            <div key={summary.vehicleId} className="rounded-2xl bg-white p-4 ring-1 ring-line">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/vehicles/${summary.vehicleId}`}
                  className="truncate text-sm font-semibold text-ink hover:text-brand"
                >
                  {summary.vehicleName}
                </Link>
                {summary.needsMoreData ? (
                  <StatusBadge tone="soon">Needs data</StatusBadge>
                ) : (
                  <StatusBadge tone="ok">Tracking</StatusBadge>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-canvas px-2.5 py-2">
                  <p className="text-slate-soft">Efficiency</p>
                  <p className="numeric mt-0.5 font-semibold text-ink">
                    {summary.isEv
                      ? formatEvEfficiency(summary.kwhPer100Km)
                      : formatFuelEconomy(summary.kmPerLitre, overview.fuelEconomyUnit)}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas px-2.5 py-2">
                  <p className="text-slate-soft">Fuel spend</p>
                  <p className="numeric mt-0.5 font-semibold text-ink">
                    {formatMoney(BigInt(summary.spendMinor), overview.currency, { compact: true })}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas px-2.5 py-2">
                  <p className="text-slate-soft">Distance</p>
                  <p className="numeric mt-0.5 font-semibold text-ink">
                    {formatDistance(summary.segmentDistanceKm, overview.distanceUnit)}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas px-2.5 py-2">
                  <p className="text-slate-soft">Fills</p>
                  <p className="numeric mt-0.5 font-semibold text-ink">
                    {summary.entries} · {summary.fuelUsed.toFixed(1)} L
                  </p>
                </div>
              </div>
              {summary.needsMoreData ? (
                <p className="mt-2 text-[10px] leading-relaxed text-slate-soft">
                  Record two consecutive full tanks with odometer readings to calculate
                  efficiency for this period.
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {overview.rows.length === 0 ? (
        <EmptyState
          icon={<Fuel className="size-5" />}
          title="No fuel entries in this view"
          description="Log a fill-up to start tracking cost and mileage. Full tanks give the most accurate efficiency."
          action={
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/fuel/new">
                <Plus className="size-4" /> Log fuel
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[10px] uppercase tracking-wide text-slate-soft">
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Vehicle</th>
                  <th className="px-4 py-2.5 font-semibold">Fuel</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Quantity</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Odometer</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Cost</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Economy</th>
                  <th className="px-4 py-2.5 font-semibold">Fill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {overview.rows.map((row) => (
                  <tr key={row.expenseId} className="group hover:bg-mint-50/50">
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-soft">
                      {formatDateOnly(row.occurredOn)}
                    </td>
                    <td className="max-w-[160px] truncate px-4 py-2.5 text-xs">
                      <Link
                        href={`/vehicles/${row.vehicleId}`}
                        className="text-ink hover:text-brand"
                      >
                        {row.vehicleName}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-soft">
                      {FUEL_TYPE_LABELS[row.fuelType] ?? row.fuelType}
                    </td>
                    <td className="numeric whitespace-nowrap px-4 py-2.5 text-right text-xs text-slate-soft">
                      {row.quantity.toFixed(2)} {FUEL_UNIT_LABELS[row.unit] ?? row.unit}
                    </td>
                    <td className="numeric px-4 py-2.5 text-right text-xs text-slate-soft">
                      {row.odometerKm !== null
                        ? formatOdometer(row.odometerKm, overview.distanceUnit)
                        : "—"}
                    </td>
                    <td className="numeric px-4 py-2.5 text-right font-semibold text-ink">
                      <Link href={`/expenses/${row.expenseId}`} className="hover:text-brand">
                        {formatMoney(BigInt(row.amountMinor), row.currency)}
                      </Link>
                    </td>
                    <td className="numeric whitespace-nowrap px-4 py-2.5 text-right text-xs">
                      {row.efficiencyKmPerLitre ? (
                        <span className="font-medium text-ink">
                          {formatFuelEconomy(row.efficiencyKmPerLitre, overview.fuelEconomyUnit)}
                        </span>
                      ) : (
                        <span className="text-slate-soft">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <StatusBadge
                        tone={row.fillType === "FULL" ? "ok" : row.fillType === "PARTIAL" ? "soon" : "archived"}
                      >
                        {FILL_TYPE_LABELS[row.fillType] ?? row.fillType}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3 rounded-2xl bg-mint-50 p-4 text-xs leading-relaxed text-brand/80 ring-1 ring-mint-200/60">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          <span className="font-semibold">How mileage works:</span> a segment starts at a
          full tank and ends at the next full tank. Any partial fills in between are
          included in that segment. Resets and corrections break the chain, so old
          readings never distort newer figures.
        </p>
      </div>
    </div>
  );
}
