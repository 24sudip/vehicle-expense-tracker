import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { getActiveVehicleOptions, getComponentOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { MaintenanceForm } from "@/features/maintenance/components/maintenance-form";
import { toDateInput, todayDateOnly } from "@/lib/dates";

export const metadata = { title: "Log Maintenance" };

export default async function NewMaintenancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [vehicles, components, settings, schedules] = await Promise.all([
    getActiveVehicleOptions(),
    getComponentOptions(),
    getSettings(),
    prisma.maintenanceSchedule.findMany({
      where: { isActive: true, vehicle: { isArchived: false } },
      select: { id: true, vehicleId: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const requestedVehicle = typeof params.vehicleId === "string" ? params.vehicleId : "";
  const requestedSchedule = typeof params.scheduleId === "string" ? params.scheduleId : "";
  const scheduleVehicle = schedules.find((schedule) => schedule.id === requestedSchedule)?.vehicleId;

  const defaultVehicleId =
    vehicles.find((vehicle) => vehicle.id === (requestedVehicle || scheduleVehicle))?.id ??
    (settings.defaultVehicleId
      ? vehicles.find((vehicle) => vehicle.id === settings.defaultVehicleId)?.id
      : undefined) ??
    vehicles[0]?.id;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title="Log maintenance"
        description="Record a service, repair or part replacement. One entry, one expense — never duplicated."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/maintenance">
              <ArrowLeft className="size-4" /> Back to maintenance
            </Link>
          </Button>
        }
      />

      <MaintenanceForm
        mode="create"
        vehicles={vehicles.map((vehicle) => ({
          id: vehicle.id,
          name: vehicle.name,
          currentOdometerKm: vehicle.currentOdometerKm,
          fuelType: vehicle.fuelType,
        }))}
        schedules={schedules}
        components={components.map((component) => ({ id: component.id, name: component.name }))}
        currency={settings.baseCurrency}
        distanceUnit={settings.distanceUnit}
        defaults={{
          occurredOn: toDateInput(todayDateOnly()),
          ...(defaultVehicleId ? { vehicleId: defaultVehicleId } : {}),
          ...(requestedSchedule && scheduleVehicle ? { scheduleId: requestedSchedule } : {}),
        }}
      />
    </div>
  );
}
