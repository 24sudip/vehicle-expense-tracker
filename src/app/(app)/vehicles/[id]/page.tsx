import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  Fuel,
  Gauge,
  Pencil,
  Plus,
  ReceiptText,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { VehicleIllustration } from "@/components/shared/vehicle-illustration";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import {
  formatDistance,
  formatFuelEconomy,
  formatOdometer,
} from "@/lib/units";
import {
  BODY_STYLE_LABELS,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_CATEGORY_LABELS,
} from "@/lib/constants";
import { getVehicleDetail } from "@/features/vehicles/queries";
import { VehicleDetailTabs } from "@/features/vehicles/components/vehicle-detail-tabs";
import { ArchiveVehicleButton } from "@/features/vehicles/components/archive-vehicle-button";
import { OdometerForm } from "@/features/vehicles/components/odometer-form";

export const metadata = { title: "Vehicle" };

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
    <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-line">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
        {label}
      </p>
      <p className="numeric mt-1 text-sm font-semibold text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[10px] text-slate-soft">{hint}</p> : null}
    </div>
  );
}

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = await getVehicleDetail(id);
  if (!vehicle) notFound();

  const typeLabel =
    vehicle.category === "CAR" && vehicle.bodyStyle
      ? BODY_STYLE_LABELS[vehicle.bodyStyle] ?? "Car"
      : VEHICLE_CATEGORY_LABELS[vehicle.category] ?? "Vehicle";
  const unitLabel = vehicle.distanceUnit === "MI" ? "mi" : "km";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Vehicle"
        title={vehicle.name}
        description={`${vehicle.manufacturer} ${vehicle.model}${vehicle.variant ? ` ${vehicle.variant}` : ""}${vehicle.modelYear ? ` · ${vehicle.modelYear}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/vehicles">
                <ArrowLeft className="size-4" /> Garage
              </Link>
            </Button>
            <ArchiveVehicleButton
              vehicleId={vehicle.id}
              archived={vehicle.isArchived}
              vehicleName={vehicle.name}
            />
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href={`/vehicles/${vehicle.id}/edit`}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          </div>
        }
      />

      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
        <div className="grid lg:grid-cols-[280px_1fr]">
          <div className="relative h-44 bg-mint-50 lg:h-full">
            {vehicle.photoUrl ? (
              <Image
                src={vehicle.photoUrl}
                alt={`${vehicle.name} photo`}
                fill
                className="object-cover"
                unoptimized
              />
            ) : (
              <VehicleIllustration
                kind={vehicle.bodyStyle ?? vehicle.category}
                className="h-full w-full"
              />
            )}
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <StatusBadge tone="ok" className="bg-white/90 backdrop-blur">
                {typeLabel}
              </StatusBadge>
              {vehicle.isDemo ? (
                <StatusBadge tone="demo" className="bg-white/90 backdrop-blur">
                  Demo
                </StatusBadge>
              ) : null}
              {vehicle.isArchived ? <StatusBadge tone="archived">Archived</StatusBadge> : null}
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-soft">
              {vehicle.registrationNumber ? (
                <span className="rounded-full bg-canvas px-2.5 py-1 font-medium text-ink">
                  {vehicle.registrationNumber}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <Fuel className="size-3.5" /> {FUEL_TYPE_LABELS[vehicle.fuelType] ?? vehicle.fuelType}
              </span>
              {vehicle.transmission ? (
                <span>{TRANSMISSION_LABELS[vehicle.transmission] ?? vehicle.transmission}</span>
              ) : null}
              {vehicle.engineCapacityCc ? <span>{vehicle.engineCapacityCc} cc</span> : null}
              {vehicle.batteryCapacityKwh ? <span>{vehicle.batteryCapacityKwh} kWh</span> : null}
              {vehicle.color ? <span>{vehicle.color}</span> : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                label="Odometer"
                value={formatOdometer(vehicle.currentOdometerKm, vehicle.distanceUnit)}
                hint="Latest recorded reading"
              />
              <Stat
                label="Recorded distance"
                value={formatDistance(vehicle.summary.distanceKm, vehicle.distanceUnit)}
                hint="From odometer history"
              />
              <Stat
                label="Fuel efficiency"
                value={
                  vehicle.summary.fuelEfficiency
                    ? formatFuelEconomy(
                        vehicle.summary.fuelEfficiency,
                        vehicle.summary.fuelEfficiencyUnit,
                      )
                    : "—"
                }
                hint={vehicle.summary.fuelEfficiency ? "Full-tank segments" : "Needs two full tanks"}
              />
              <Stat
                label="Cost per km"
                value={
                  vehicle.summary.costPerKm
                    ? `${formatMoney(
                        BigInt(Math.round(vehicle.summary.costPerKm * 100)),
                        vehicle.currency,
                        { decimals: true },
                      )} / ${unitLabel}`
                    : "—"
                }
                hint="Running spend ÷ distance"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Stat
                label="Lifetime spend"
                value={formatMoney(BigInt(vehicle.summary.lifetimeSpendMinor), vehicle.currency, {
                  compact: true,
                })}
                hint={`${vehicle.summary.expenseCount} records`}
              />
              <Stat
                label="Fuel"
                value={formatMoney(BigInt(vehicle.summary.fuelSpendMinor), vehicle.currency, {
                  compact: true,
                })}
              />
              <Stat
                label="Maintenance"
                value={formatMoney(
                  BigInt(vehicle.summary.maintenanceSpendMinor),
                  vehicle.currency,
                  { compact: true },
                )}
              />
              <Stat
                label="Parts & repairs"
                value={formatMoney(BigInt(vehicle.summary.partsSpendMinor), vehicle.currency, {
                  compact: true,
                })}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <Button asChild className="h-11 justify-start gap-2 bg-brand text-white hover:bg-brand-deep">
          <Link href={`/expenses/new?vehicleId=${vehicle.id}`}>
            <Plus className="size-4" /> Add expense
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-11 justify-start gap-2 bg-white">
          <Link href={`/fuel/new?vehicleId=${vehicle.id}`}>
            <Fuel className="size-4" /> Log fuel
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-11 justify-start gap-2 bg-white">
          <Link href={`/maintenance/new?vehicleId=${vehicle.id}`}>
            <Wrench className="size-4" /> Log maintenance
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Ownership & key dates"
          description="Purchase price is tracked separately and never counted as an expense."
        >
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="text-xs text-slate-soft">Ownership cost (purchase + running)</dt>
              <dd className="numeric text-sm font-semibold text-ink">
                {formatMoney(BigInt(vehicle.summary.ownershipCostMinor), vehicle.currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="text-xs text-slate-soft">Purchase price</dt>
              <dd className="numeric text-sm font-semibold text-ink">
                {vehicle.purchasePriceMinor
                  ? formatMoney(BigInt(vehicle.purchasePriceMinor), vehicle.currency)
                  : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="text-xs text-slate-soft">Purchase date</dt>
              <dd className="text-sm font-medium text-ink">
                {formatDateOnly(vehicle.purchaseDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="text-xs text-slate-soft">Registration date</dt>
              <dd className="text-sm font-medium text-ink">
                {formatDateOnly(vehicle.registrationDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="flex items-center gap-1 text-xs text-slate-soft">
                <ShieldCheck className="size-3.5" /> Insurance expiry
              </dt>
              <dd className="text-sm font-medium text-ink">
                {formatDateOnly(vehicle.insuranceExpiryDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-2">
              <dt className="flex items-center gap-1 text-xs text-slate-soft">
                <CalendarClock className="size-3.5" /> Registration expiry
              </dt>
              <dd className="text-sm font-medium text-ink">
                {formatDateOnly(vehicle.registrationExpiryDate)}
              </dd>
            </div>
            {vehicle.vin ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-slate-soft">VIN</dt>
                <dd className="truncate text-sm font-medium text-ink">{vehicle.vin}</dd>
              </div>
            ) : null}
            {vehicle.engineNumber ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs text-slate-soft">Engine number</dt>
                <dd className="truncate text-sm font-medium text-ink">{vehicle.engineNumber}</dd>
              </div>
            ) : null}
          </dl>
          {vehicle.notes ? (
            <p className="mt-4 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-slate-soft">
              {vehicle.notes}
            </p>
          ) : null}
        </SectionCard>

        <SectionCard title="Odometer" description="Add readings without creating an expense.">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-canvas p-3">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-soft">Current</p>
                <p className="numeric text-lg font-semibold text-ink">
                  {formatOdometer(vehicle.currentOdometerKm, vehicle.distanceUnit)}
                </p>
              </div>
              <Gauge className="size-6 text-brand/60" />
            </div>
            <OdometerForm vehicleId={vehicle.id} unitLabel={unitLabel} />
            <p className="text-[11px] leading-relaxed text-slate-soft">
              Readings feed distance and mileage calculations. Use a correction only
              when the odometer was reset or replaced.
            </p>
          </div>
        </SectionCard>
      </div>

      <div className="flex items-center gap-2">
        <ReceiptText className="size-4 text-brand" />
        <h2 className="text-sm font-semibold text-ink">Vehicle history</h2>
      </div>
      <VehicleDetailTabs vehicle={vehicle} />
    </div>
  );
}
