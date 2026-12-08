import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";

export const metadata = { title: "Add Vehicle" };

export default function NewVehiclePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Garage"
        title="Add a vehicle"
        description="Start with the basics. You can add photos, expiry dates and technical details now or later."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/vehicles">
              <ArrowLeft className="size-4" /> Back to garage
            </Link>
          </Button>
        }
      />
      <VehicleForm mode="create" />
    </div>
  );
}
