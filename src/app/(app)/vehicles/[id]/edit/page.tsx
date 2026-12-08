import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";
import { getVehicleDetail } from "@/features/vehicles/queries";
import { toDateInput, todayDateOnly } from "@/lib/dates";
import { formatMinorAmountForInput } from "@/lib/money";
import { kmToDisplay } from "@/lib/units";

export const metadata = { title: "Edit Vehicle" };

export default async function EditVehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = await getVehicleDetail(id);
  if (!vehicle) notFound();

  const currentOdometer =
    vehicle.distanceUnit === "MI"
      ? kmToDisplay(vehicle.currentOdometerKm, "MI").toFixed(0)
      : vehicle.currentOdometerKm.toFixed(0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Garage"
        title={`Edit ${vehicle.name}`}
        description="Update the details you use for filters, reminders and reports."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href={`/vehicles/${vehicle.id}`}>
              <ArrowLeft className="size-4" /> Back to vehicle
            </Link>
          </Button>
        }
      />
      <VehicleForm
        mode="edit"
        vehicleId={vehicle.id}
        photoUrl={vehicle.photoUrl}
        defaults={{
          name: vehicle.name,
          manufacturer: vehicle.manufacturer,
          model: vehicle.model,
          variant: vehicle.variant ?? "",
          category: vehicle.category,
          bodyStyle: vehicle.bodyStyle ?? "",
          modelYear: vehicle.modelYear?.toString() ?? "",
          registrationNumber: vehicle.registrationNumber ?? "",
          registrationDate: toDateInput(vehicle.registrationDate),
          purchaseDate: toDateInput(vehicle.purchaseDate),
          purchasePrice: formatMinorAmountForInput(vehicle.purchasePriceMinor, vehicle.currency),
          currentOdometer,
          odometerDate: toDateInput(todayDateOnly()),
          fuelType: vehicle.fuelType,
          engineCapacityCc: vehicle.engineCapacityCc?.toString() ?? "",
          batteryCapacityKwh: vehicle.batteryCapacityKwh?.toString() ?? "",
          transmission: vehicle.transmission ?? "",
          color: vehicle.color ?? "",
          vin: vehicle.vin ?? "",
          engineNumber: vehicle.engineNumber ?? "",
          insuranceExpiryDate: toDateInput(vehicle.insuranceExpiryDate),
          registrationExpiryDate: toDateInput(vehicle.registrationExpiryDate),
          notes: vehicle.notes ?? "",
          removePhoto: "",
          odometerIsCorrection: "",
        }}
      />
    </div>
  );
}
