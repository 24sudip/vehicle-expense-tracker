import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getVehicleOptionsIncludingArchived } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { getFuelDetail } from "@/features/fuel/queries";
import { getFuelSubcategoryOptions } from "@/features/fuel/service";
import { FuelForm } from "@/features/fuel/components/fuel-form";
import { toDateInput } from "@/lib/dates";
import { formatMinorAmountForInput } from "@/lib/money";

export const metadata = { title: "Edit Fuel Entry" };

export default async function EditFuelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const fuel = await getFuelDetail(id);
  if (!fuel) notFound();

  const [vehicles, settings, fuelOptions] = await Promise.all([
    getVehicleOptionsIncludingArchived(),
    getSettings(),
    getFuelSubcategoryOptions(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Fuel & Mileage"
        title="Edit fuel entry"
        description={`${fuel.vehicleName} · ${fuel.quantity} ${fuel.unit === "LITRE" ? "L" : fuel.unit}`}
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href={`/expenses/${fuel.expenseId}`}>
              <ArrowLeft className="size-4" /> Back to entry
            </Link>
          </Button>
        }
      />

      <FuelForm
        mode="edit"
        expenseId={fuel.expenseId}
        vehicles={vehicles.map((vehicle) => ({
          id: vehicle.id,
          name: vehicle.name,
          fuelType: vehicle.fuelType,
          currentOdometerKm: vehicle.currentOdometerKm,
        }))}
        subcategories={fuelOptions.subcategories}
        currency={settings.baseCurrency}
        distanceUnit={settings.distanceUnit}
        attachments={fuel.attachments}
        defaults={{
          vehicleId: fuel.vehicleId,
          occurredOn: toDateInput(fuel.occurredOn),
          amount: formatMinorAmountForInput(fuel.amountMinor, fuel.currency),
          quantity: String(fuel.quantity),
          unit: fuel.unit as "LITRE" | "KWH" | "GALLON" | "KG" | "CUBIC_METRE",
          unitPrice: fuel.unitPriceMinor
            ? formatMinorAmountForInput(fuel.unitPriceMinor, fuel.currency)
            : "",
          fillType: fuel.fillType as "FULL" | "PARTIAL" | "UNKNOWN",
          fuelType: fuel.fuelType,
          odometer:
            fuel.odometerKm !== null ? String(Math.round(fuel.odometerKm)) : "",
          vendor: fuel.vendor ?? "",
          paymentMethod: fuel.paymentMethod ?? "",
          notes: fuel.notes ?? "",
          subcategoryId: fuel.subcategoryId ?? "",
        }}
      />
    </div>
  );
}
