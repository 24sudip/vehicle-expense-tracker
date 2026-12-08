import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getActiveVehicleOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { ScheduleForm } from "@/features/maintenance/components/schedule-form";
import { getScheduleDetail } from "@/features/maintenance/queries";
import { toDateInput } from "@/lib/dates";

export const metadata = { title: "Edit Schedule" };

export default async function EditSchedulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const schedule = await getScheduleDetail(id);
  if (!schedule) notFound();

  const [vehicles, settings] = await Promise.all([
    getActiveVehicleOptions(),
    getSettings(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title={`Edit ${schedule.name}`}
        description="Changes affect derived reminders immediately."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/maintenance/schedules">
              <ArrowLeft className="size-4" /> Back to schedules
            </Link>
          </Button>
        }
      />
      <ScheduleForm
        mode="edit"
        scheduleId={schedule.id}
        vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, name: vehicle.name }))}
        distanceUnit={settings.distanceUnit}
        defaults={{
          vehicleId: schedule.vehicleId,
          name: schedule.name,
          serviceType: schedule.serviceType as never,
          intervalKm: schedule.intervalKm?.toString() ?? "",
          intervalMonths: schedule.intervalMonths?.toString() ?? "",
          lastServiceDate: toDateInput(schedule.lastServiceDate),
          lastServiceOdometer:
            schedule.lastServiceOdometerKm !== null
              ? String(Math.round(schedule.lastServiceOdometerKm))
              : "",
          nextDueDate: toDateInput(schedule.nextDueDate),
          nextDueOdometer:
            schedule.nextDueOdometerKm !== null
              ? String(Math.round(schedule.nextDueOdometerKm))
              : "",
          notes: schedule.notes ?? "",
          isActive: schedule.isActive ? "on" : "",
        }}
      />
    </div>
  );
}
