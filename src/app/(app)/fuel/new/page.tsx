import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { getFuelSubcategoryOptions } from "@/features/fuel/service";
import { FuelForm } from "@/features/fuel/components/fuel-form";
import { toDateInput, todayDateOnly } from "@/lib/dates";

export const metadata = { title: "Log Fuel" };

export default async function NewFuelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [vehicles, settings, fuelOptions] = await Promise.all([
    getActiveVehicleOptions(),
    getSettings(),
    getFuelSubcategoryOptions(),
  ]);

  const requested = typeof params.vehicleId === "string" ? params.vehicleId : "";
  const defaultVehicleId =
    vehicles.find((vehicle) => vehicle.id === requested)?.id ??
    (settings.defaultVehicleId
      ? vehicles.find((vehicle) => vehicle.id === settings.defaultVehicleId)?.id
      : undefined) ??
    vehicles[0]?.id;

  const selected = vehicles.find((vehicle) => vehicle.id === defaultVehicleId);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Fuel & Mileage"
        title="Log a fill-up"
        description="Record every fill. Mileage is calculated only from complete full-tank segments, so partial fills never distort your economy figures."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/fuel">
              <ArrowLeft className="size-4" /> Back to fuel
            </Link>
          </Button>
        }
      />

      <FuelForm
        mode="create"
        vehicles={vehicles.map((vehicle) => ({
          id: vehicle.id,
          name: vehicle.name,
          fuelType: vehicle.fuelType,
          currentOdometerKm: vehicle.currentOdometerKm,
        }))}
        subcategories={fuelOptions.subcategories}
        currency={settings.baseCurrency}
        distanceUnit={settings.distanceUnit}
        defaults={{
          occurredOn: toDateInput(todayDateOnly()),
          ...(defaultVehicleId ? { vehicleId: defaultVehicleId } : {}),
          ...(selected ? { fuelType: selected.fuelType } : {}),
        }}
      />
    </div>
  );
}
