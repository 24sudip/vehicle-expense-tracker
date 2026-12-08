import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { ScheduleForm } from "@/features/maintenance/components/schedule-form";

export const metadata = { title: "Add Schedule" };

export default async function NewSchedulePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [vehicles, settings] = await Promise.all([
    getActiveVehicleOptions(),
    getSettings(),
  ]);
  const requested = typeof params.vehicleId === "string" ? params.vehicleId : "";
  const defaultVehicleId =
    vehicles.find((vehicle) => vehicle.id === requested)?.id ??
    (settings.defaultVehicleId
      ? vehicles.find((vehicle) => vehicle.id === settings.defaultVehicleId)?.id
      : undefined) ??
    vehicles[0]?.id;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title="Add a schedule"
        description="Give recurring services a time or distance interval. The app will remind you automatically."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/maintenance/schedules">
              <ArrowLeft className="size-4" /> Back to schedules
            </Link>
          </Button>
        }
      />
      <ScheduleForm
        mode="create"
        vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, name: vehicle.name }))}
        distanceUnit={settings.distanceUnit}
        defaults={{
          ...(defaultVehicleId ? { vehicleId: defaultVehicleId } : {}),
          isActive: "on",
        }}
      />
    </div>
  );
}
