import Link from "next/link";
import { ArrowUpRight, Gauge, Wrench } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { VehicleIllustration } from "@/components/shared/vehicle-illustration";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import { BODY_STYLE_LABELS, VEHICLE_CATEGORY_LABELS } from "@/lib/constants";
import type { DashboardVehicle } from "../queries";

const REMINDER_TONE = {
  overdue: "overdue",
  soon: "soon",
  upcoming: "upcoming",
} as const;

export function VehicleCard({
  vehicle,
  currency,
  distanceUnit,
}: {
  vehicle: DashboardVehicle;
  currency: string;
  distanceUnit: "KM" | "MI";
}) {
  const typeLabel =
    vehicle.category === "CAR" && vehicle.bodyStyle
      ? BODY_STYLE_LABELS[vehicle.bodyStyle] ?? "Car"
      : VEHICLE_CATEGORY_LABELS[vehicle.category] ?? "Vehicle";

  return (
    <Link
      href={`/vehicles/${vehicle.id}`}
      className="group flex w-[248px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(20,45,61,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <div className="relative h-[104px] overflow-hidden">
        <VehicleIllustration
          kind={vehicle.bodyStyle ?? vehicle.category}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <StatusBadge tone="ok" className="bg-white/90 text-brand backdrop-blur">
            {typeLabel}
          </StatusBadge>
          {vehicle.isDemo ? (
            <StatusBadge tone="demo" className="bg-white/90 backdrop-blur">
              Demo
            </StatusBadge>
          ) : null}
        </div>
        <span className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-white/80 text-brand opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <p className="truncate text-sm font-semibold text-ink">{vehicle.name}</p>
          <p className="truncate text-[11px] text-slate-soft">
            {vehicle.manufacturer} {vehicle.model}
            {vehicle.registrationNumber ? ` \u00B7 ${vehicle.registrationNumber}` : ""}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-canvas px-2.5 py-2">
            <p className="flex items-center gap-1 text-slate-soft">
              <Gauge className="size-3" /> Odometer
            </p>
            <p className="numeric mt-1 font-semibold text-ink">
              {formatOdometer(vehicle.currentOdometerKm, distanceUnit)}
            </p>
          </div>
          <div className="rounded-lg bg-canvas px-2.5 py-2">
            <p className="flex items-center gap-1 text-slate-soft">
              <Wrench className="size-3" /> Last service
            </p>
            <p className="mt-1 font-semibold text-ink">
              {vehicle.lastServiceOn ? formatDateOnly(vehicle.lastServiceOn, "dd MMM") : "\u2014"}
            </p>
          </div>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-soft">Lifetime spend</p>
            <p className="numeric text-sm font-semibold text-ink">
              {formatMoney(BigInt(vehicle.lifetimeSpendMinor), currency, { compact: true })}
            </p>
          </div>
          {vehicle.reminderStatus ? (
            <StatusBadge tone={REMINDER_TONE[vehicle.reminderStatus]}>
              {vehicle.reminderStatus === "overdue"
                ? "Overdue"
                : vehicle.reminderStatus === "soon"
                  ? "Due soon"
                  : "Upcoming"}
            </StatusBadge>
          ) : (
            <StatusBadge tone="ok">Up to date</StatusBadge>
          )}
        </div>
      </div>
    </Link>
  );
}
