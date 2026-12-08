import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getActiveVehicleOptions, getCategoryOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { ExpenseForm } from "@/features/expenses/components/expense-form";
import { toDateInput, todayDateOnly } from "@/lib/dates";

export const metadata = { title: "Add Expense" };

export default async function NewExpensePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const [vehicles, categories, settings] = await Promise.all([
    getActiveVehicleOptions(),
    getCategoryOptions(),
    getSettings(),
  ]);

  const generalCategories = categories
    .filter((category) => category.group !== "FUEL" && category.group !== "MAINTENANCE")
    .map((category) => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      group: category.group,
      subcategories: category.subcategories,
    }));

  const requestedVehicle =
    typeof params.vehicleId === "string" ? params.vehicleId : "";
  const defaultVehicleId =
    vehicles.find((vehicle) => vehicle.id === requestedVehicle)?.id ??
    (settings.defaultVehicleId
      ? vehicles.find((vehicle) => vehicle.id === settings.defaultVehicleId)?.id
      : undefined) ??
    vehicles[0]?.id;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Ledger"
        title="Add an expense"
        description="Record running costs, parts, repairs or anything else that is not fuel or a scheduled service."
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href="/expenses">
              <ArrowLeft className="size-4" /> Back to expenses
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 rounded-2xl bg-mint-50 p-3 text-xs text-brand/80 ring-1 ring-mint-200/60">
        <span className="font-semibold">Looking for fuel or servicing?</span>
        <Link href="/fuel/new" className="underline underline-offset-2 hover:text-brand">
          Log fuel
        </Link>
        <span aria-hidden>·</span>
        <Link href="/maintenance/new" className="underline underline-offset-2 hover:text-brand">
          Log maintenance
        </Link>
        <span className="text-brand/60">
          Using their forms keeps mileage and schedules accurate.
        </span>
      </div>

      <ExpenseForm
        mode="create"
        currency={settings.baseCurrency}
        distanceUnit={settings.distanceUnit}
        vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, name: vehicle.name }))}
        categories={generalCategories}
        defaults={{
          occurredOn: toDateInput(todayDateOnly()),
          ...(defaultVehicleId ? { vehicleId: defaultVehicleId } : {}),
        }}
      />
    </div>
  );
}
