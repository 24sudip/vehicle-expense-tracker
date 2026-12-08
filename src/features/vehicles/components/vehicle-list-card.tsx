import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Pencil } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { VehicleIllustration } from "@/components/shared/vehicle-illustration";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import { BODY_STYLE_LABELS, VEHICLE_CATEGORY_LABELS } from "@/lib/constants";
import type { VehicleListItem } from "../queries";

export function VehicleListCard({
  vehicle,
  currency,
  distanceUnit,
}: {
  vehicle: VehicleListItem;
  currency: string;
  distanceUnit: "KM" | "MI";
}) {
  const typeLabel =
    vehicle.category === "CAR" && vehicle.bodyStyle
      ? BODY_STYLE_LABELS[vehicle.bodyStyle] ?? "Car"
      : VEHICLE_CATEGORY_LABELS[vehicle.category] ?? "Vehicle";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-line transition-shadow hover:shadow-[0_20px_44px_-28px_rgba(20,45,61,0.35)]">
      <div className="relative h-[132px] overflow-hidden bg-mint-50">
        {vehicle.photoUrl ? (
          <Image
            src={vehicle.photoUrl}
            alt={`${vehicle.name} photo`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            unoptimized
          />
        ) : (
          <VehicleIllustration
            kind={vehicle.bodyStyle ?? vehicle.category}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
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

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-ink">{vehicle.name}</h3>
            <p className="truncate text-[11px] text-slate-soft">
              {vehicle.manufacturer} {vehicle.model}
              {vehicle.registrationNumber ? ` · ${vehicle.registrationNumber}` : ""}
            </p>
          </div>
          <Button asChild variant="ghost" size="icon" className="size-7 shrink-0 text-slate-soft hover:bg-mint-50 hover:text-brand">
            <Link href={`/vehicles/${vehicle.id}/edit`} aria-label={`Edit ${vehicle.name}`}>
              <Pencil className="size-3.5" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[11px]">
          <div className="rounded-lg bg-canvas px-2.5 py-2">
            <p className="text-slate-soft">Odometer</p>
            <p className="mt-0.5 truncate font-semibold text-ink">
              {formatOdometer(vehicle.currentOdometerKm, distanceUnit)}
            </p>
          </div>
          <div className="rounded-lg bg-canvas px-2.5 py-2">
            <p className="text-slate-soft">Expenses</p>
            <p className="mt-0.5 font-semibold text-ink">{vehicle.expenseCount}</p>
          </div>
          <div className="rounded-lg bg-canvas px-2.5 py-2">
            <p className="text-slate-soft">Last service</p>
            <p className="mt-0.5 truncate font-semibold text-ink">
              {vehicle.lastServiceOn ? formatDateOnly(vehicle.lastServiceOn, "dd MMM") : "—"}
            </p>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-slate-soft">Lifetime spend</p>
            <p className="numeric text-sm font-semibold text-ink">
              {formatMoney(BigInt(vehicle.lifetimeSpendMinor), currency, { compact: true })}
            </p>
          </div>
          <Button asChild size="sm" variant="ghost" className="gap-1 text-xs text-brand hover:bg-mint-50">
            <Link href={`/vehicles/${vehicle.id}`}>
              Open <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
