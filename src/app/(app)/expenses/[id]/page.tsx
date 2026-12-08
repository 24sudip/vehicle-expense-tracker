import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Fuel,
  Gauge,
  Paperclip,
  Pencil,
  ReceiptText,
  Store,
  Wrench,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import {
  EXPENSE_GROUP_COLORS,
  EXPENSE_GROUP_LABELS,
  FILL_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  MAINTENANCE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import { getSettings } from "@/lib/server/settings";
import { getExpenseDetail } from "@/features/expenses/queries";
import { DeleteExpenseButton } from "@/features/expenses/components/delete-expense-button";

export const metadata = { title: "Expense" };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line/70 py-2.5 last:border-0">
      <dt className="text-xs text-slate-soft">{label}</dt>
      <dd className="max-w-[60%] text-right text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}

export default async function ExpenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [expense, settings] = await Promise.all([getExpenseDetail(id), getSettings()]);
  if (!expense) notFound();

  const editHref =
    expense.kind === "fuel"
      ? `/fuel/${expense.id}/edit`
      : expense.kind === "maintenance"
        ? `/maintenance/${expense.id}/edit`
        : `/expenses/${expense.id}/edit`;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Expense"
        title={expense.description || expense.categoryName}
        description={`${expense.vehicleName} · ${formatDateOnly(expense.occurredOn)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/expenses">
                <ArrowLeft className="size-4" /> Expenses
              </Link>
            </Button>
            <DeleteExpenseButton expenseId={expense.id} />
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href={editHref}>
                <Pencil className="size-4" /> Edit
              </Link>
            </Button>
          </div>
        }
      />

      <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-line">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-2xl text-white"
          style={{
            backgroundColor: EXPENSE_GROUP_COLORS[expense.categoryGroup] ?? "#B9C7D1",
          }}
        >
          {expense.kind === "fuel" ? (
            <Fuel className="size-5" />
          ) : expense.kind === "maintenance" ? (
            <Wrench className="size-5" />
          ) : (
            <ReceiptText className="size-5" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-soft">
            Amount
          </p>
          <p className="numeric text-2xl font-semibold text-ink">
            {formatMoney(BigInt(expense.amountMinor), expense.currency)}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge tone="ok">
            {EXPENSE_GROUP_LABELS[expense.categoryGroup] ?? expense.categoryName}
          </StatusBadge>
          {expense.isRecurring ? <StatusBadge tone="upcoming">Recurring</StatusBadge> : null}
          {expense.attachments.length > 0 ? (
            <StatusBadge tone="soon">
              <Paperclip className="mr-1 size-3" /> Receipt
            </StatusBadge>
          ) : null}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Record details"
          description="This is the single source of truth for the expense."
        >
          <dl>
            <Row label="Vehicle" value={<Link className="text-brand hover:underline" href={`/vehicles/${expense.vehicleId}`}>{expense.vehicleName}</Link>} />
            <Row
              label="Category"
              value={
                <>
                  {expense.categoryName}
                  {expense.subcategoryName ? ` · ${expense.subcategoryName}` : ""}
                </>
              }
            />
            <Row
              label="Date"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5 text-slate-soft" />
                  {formatDateOnly(expense.occurredOn)}
                </span>
              }
            />
            <Row
              label="Odometer"
              value={
                expense.odometerKm !== null ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Gauge className="size-3.5 text-slate-soft" />
                    {formatOdometer(expense.odometerKm, settings.distanceUnit)}
                  </span>
                ) : (
                  "Not recorded"
                )
              }
            />
            <Row
              label="Vendor"
              value={
                expense.vendor ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Store className="size-3.5 text-slate-soft" />
                    {expense.vendor}
                  </span>
                ) : (
                  "Not recorded"
                )
              }
            />
            <Row
              label="Payment"
              value={
                expense.paymentMethod
                  ? PAYMENT_METHOD_LABELS[expense.paymentMethod] ?? expense.paymentMethod
                  : "Not recorded"
              }
            />
            <Row label="Tags" value={expense.tags || "—"} />
            {expense.notes ? <Row label="Notes" value={expense.notes} /> : null}
          </dl>
        </SectionCard>

        <div className="space-y-4">
          {expense.fuel ? (
            <SectionCard title="Fuel details" description="Linked to the fuel log.">
              <dl>
                <Row
                  label="Fuel type"
                  value={FUEL_TYPE_LABELS[expense.fuel.fuelType] ?? expense.fuel.fuelType}
                />
                <Row
                  label="Quantity"
                  value={`${expense.fuel.quantity} ${expense.fuel.unit === "LITRE" ? "L" : expense.fuel.unit}`}
                />
                <Row
                  label="Fill type"
                  value={FILL_TYPE_LABELS[expense.fuel.fillType] ?? expense.fuel.fillType}
                />
                {expense.fuel.unitPriceMinor ? (
                  <Row
                    label="Unit price"
                    value={formatMoney(BigInt(expense.fuel.unitPriceMinor), expense.currency, {
                      decimals: true,
                    })}
                  />
                ) : null}
              </dl>
            </SectionCard>
          ) : null}

          {expense.maintenance ? (
            <SectionCard title="Service details" description="Linked to maintenance history.">
              <dl>
                <Row
                  label="Service type"
                  value={
                    MAINTENANCE_TYPE_LABELS[expense.maintenance.serviceType] ??
                    expense.maintenance.serviceType
                  }
                />
                <Row label="Technician" value={expense.maintenance.technician || "—"} />
                <Row label="Parts replaced" value={expense.maintenance.partsReplaced || "—"} />
                <Row
                  label="Warranty until"
                  value={formatDateOnly(expense.maintenance.warrantyUntil)}
                />
                <Row
                  label="Next service"
                  value={
                    expense.maintenance.nextServiceDate
                      ? formatDateOnly(expense.maintenance.nextServiceDate)
                      : "—"
                  }
                />
              </dl>
            </SectionCard>
          ) : null}

          <SectionCard
            title="Receipts"
            description="Stored in the local app data folder."
          >
            {expense.attachments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line bg-canvas/60 px-3 py-6 text-center text-xs text-slate-soft">
                No receipt attached.
              </p>
            ) : (
              <ul className="space-y-2">
                {expense.attachments.map((attachment) => (
                  <li key={attachment.id}>
                    <a
                      href={attachment.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-xs font-medium text-brand transition-colors hover:bg-mint-50"
                    >
                      <Paperclip className="size-3.5 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{attachment.originalName}</span>
                      <ExternalLink className="size-3.5 shrink-0 text-slate-soft" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
