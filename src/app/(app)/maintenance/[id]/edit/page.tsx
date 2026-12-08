import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { getVehicleOptionsIncludingArchived, getComponentOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { MaintenanceForm } from "@/features/maintenance/components/maintenance-form";
import { getMaintenanceDetail } from "@/features/maintenance/queries";
import { toDateInput } from "@/lib/dates";
import { formatMinorAmountForInput } from "@/lib/money";

export const metadata = { title: "Edit Maintenance" };

export default async function EditMaintenancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getMaintenanceDetail(id);
  if (!record) notFound();

  const [vehicles, components, settings, schedules] = await Promise.all([
    getVehicleOptionsIncludingArchived(),
    getComponentOptions(),
    getSettings(),
    prisma.maintenanceSchedule.findMany({
      where: { vehicle: { isArchived: false } },
      select: { id: true, vehicleId: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Maintenance"
        title="Edit maintenance"
        description={`${record.vehicleName} · ${record.serviceType.replaceAll("_", " ").toLowerCase()}`}
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href={`/expenses/${record.expenseId}`}>
              <ArrowLeft className="size-4" /> Back to entry
            </Link>
          </Button>
        }
      />

      <MaintenanceForm
        mode="edit"
        expenseId={record.expenseId}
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
        attachments={record.attachments}
        defaults={{
          vehicleId: record.vehicleId,
          occurredOn: toDateInput(record.occurredOn),
          amount: formatMinorAmountForInput(record.amountMinor, record.currency),
          serviceType: record.serviceType as never,
          odometer: record.odometerKm !== null ? String(Math.round(record.odometerKm)) : "",
          technician: record.technician ?? "",
          vendor: record.vendor ?? "",
          partsReplaced: record.partsReplaced ?? "",
          description: record.description ?? "",
          notes: record.notes ?? "",
          paymentMethod: record.paymentMethod ?? "",
          warrantyUntil: toDateInput(record.warrantyUntil),
          warrantyNotes: record.warrantyNotes ?? "",
          nextServiceDate: toDateInput(record.nextServiceDate),
          nextServiceOdometer:
            record.nextServiceOdometerKm !== null
              ? String(Math.round(record.nextServiceOdometerKm))
              : "",
          scheduleId: record.scheduleId ?? "",
          componentId: record.componentReplacement?.componentId ?? "",
          componentBrand: record.componentReplacement?.brand ?? "",
          componentModel: record.componentReplacement?.modelSpec ?? "",
          componentWarrantyMonths: "",
        }}
      />
    </div>
  );
}
