import Link from "next/link";
import { Car, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getVehiclesList } from "@/features/vehicles/queries";
import { VehicleListCard } from "@/features/vehicles/components/vehicle-list-card";
import { getSettings } from "@/lib/server/settings";

export const metadata = { title: "My Vehicles" };

export default async function VehiclesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const tab = params.tab === "archived" ? "archived" : "active";

  const [vehicles, settings] = await Promise.all([
    getVehiclesList({ q, tab }),
    getSettings(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Garage"
        title="My vehicles"
        description="Everything you own, with its running history in one place. Archive a vehicle to retire it without losing a single record."
        actions={
          <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
            <Link href="/vehicles/new">
              <Plus className="size-4" /> Add vehicle
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-3 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 rounded-full bg-canvas p-1">
          <Link
            href={`/vehicles${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              tab === "active" ? "bg-white text-brand shadow-sm" : "text-slate-soft hover:text-ink"
            }`}
          >
            Active
          </Link>
          <Link
            href={`/vehicles?tab=archived${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              tab === "archived" ? "bg-white text-brand shadow-sm" : "text-slate-soft hover:text-ink"
            }`}
          >
            Archived
          </Link>
        </div>

        <form action="/vehicles" method="get" className="relative w-full sm:max-w-xs">
          {tab === "archived" ? <input type="hidden" name="tab" value="archived" /> : null}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-soft" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search name, model or plate"
            className="h-9 bg-canvas pl-9"
          />
        </form>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={<Car className="size-5" />}
          title={q ? "No vehicles match that search" : tab === "archived" ? "No archived vehicles" : "Your garage is empty"}
          description={
            q
              ? "Try a different name, model or registration number."
              : tab === "archived"
                ? "Vehicles you archive will appear here, with their history intact."
                : "Add a car, motorcycle, scooter or pickup to start tracking expenses and maintenance."
          }
          action={
            !q && tab === "active" ? (
              <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
                <Link href="/vehicles/new">
                  <Plus className="size-4" /> Add your first vehicle
                </Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <div>
          <p className="mb-3 text-xs text-slate-soft">
            {vehicles.length} {tab === "archived" ? "archived" : "active"} vehicle
            {vehicles.length === 1 ? "" : "s"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {vehicles.map((vehicle) => (
              <VehicleListCard
                key={vehicle.id}
                vehicle={vehicle}
                currency={settings.baseCurrency}
                distanceUnit={settings.distanceUnit}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
