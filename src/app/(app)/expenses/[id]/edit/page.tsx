import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { getActiveVehicleOptions, getCategoryOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import { ExpenseForm } from "@/features/expenses/components/expense-form";
import { getExpenseDetail } from "@/features/expenses/queries";
import { toDateInput } from "@/lib/dates";
import { formatMinorAmountForInput } from "@/lib/money";

export const metadata = { title: "Edit Expense" };

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const expense = await getExpenseDetail(id);
  if (!expense) notFound();
  if (expense.kind === "fuel") redirect(`/fuel/${expense.id}/edit`);
  if (expense.kind === "maintenance") redirect(`/maintenance/${expense.id}/edit`);

  const [vehicles, categories, settings] = await Promise.all([
    getActiveVehicleOptions(),
    getCategoryOptions(),
    getSettings(),
  ]);

  const vehicleOptions = vehicles.some((vehicle) => vehicle.id === expense.vehicleId)
    ? vehicles
    : [
        ...vehicles,
        {
          id: expense.vehicleId,
          name: `${expense.vehicleName} (archived)`,
          manufacturer: "",
          model: "",
          category: "OTHER",
          bodyStyle: null,
          fuelType: "OTHER",
          currentOdometerKm: 0,
          odometerUnit: settings.distanceUnit,
          isDemo: false,
        },
      ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Ledger"
        title="Edit expense"
        description={expense.description || expense.categoryName}
        actions={
          <Button asChild variant="outline" className="gap-1.5 bg-white">
            <Link href={`/expenses/${expense.id}`}>
              <ArrowLeft className="size-4" /> Back to expense
            </Link>
          </Button>
        }
      />

      <ExpenseForm
        mode="edit"
        expenseId={expense.id}
        currency={expense.currency}
        distanceUnit={settings.distanceUnit}
        vehicles={vehicleOptions.map((vehicle) => ({ id: vehicle.id, name: vehicle.name }))}
        categories={categories}
        attachments={expense.attachments}
        defaults={{
          vehicleId: expense.vehicleId,
          categoryId: expense.categoryId,
          subcategoryId: expense.subcategoryId ?? "",
          occurredOn: toDateInput(expense.occurredOn),
          amount: formatMinorAmountForInput(expense.amountMinor, expense.currency),
          description: expense.description ?? "",
          odometer:
            expense.odometerKm != null
              ? String(Math.round(expense.odometerKm))
              : "",
          vendor: expense.vendor ?? "",
          paymentMethod: expense.paymentMethod ?? "",
          notes: expense.notes ?? "",
          tags: expense.tags ?? "",
          isRecurring: expense.isRecurring ? "on" : "",
        }}
      />
    </div>
  );
}
