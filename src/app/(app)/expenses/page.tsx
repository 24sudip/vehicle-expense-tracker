import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  ReceiptText,
  Paperclip,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import { EXPENSE_GROUP_COLORS, EXPENSE_GROUP_LABELS } from "@/lib/constants";
import { getActiveVehicleOptions, getCategoryOptions } from "@/lib/server/lookups";
import { getSettings } from "@/lib/server/settings";
import {
  getExpensesList,
  parseExpenseFilters,
} from "@/features/expenses/queries";
import { ExpenseFilters } from "@/features/expenses/components/expense-filters";

export const metadata = { title: "All Expenses" };

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const filters = parseExpenseFilters(raw);

  const [result, vehicles, categories, settings] = await Promise.all([
    getExpensesList(filters),
    getActiveVehicleOptions(),
    getCategoryOptions(),
    getSettings(),
  ]);

  const currentParams = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value) currentParams.set(key, value);
  }
  const exportHref = `/api/expenses/export?${currentParams.toString()}`;

  function pageHref(page: number) {
    const params = new URLSearchParams(currentParams);
    params.set("page", String(page));
    return `/expenses?${params.toString()}`;
  }

  const perPage = result.perPage;
  const startIndex = (result.page - 1) * perPage + 1;
  const endIndex = Math.min(result.total, result.page * perPage);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Ledger"
        title="All expenses"
        description="A single ledger for every cost. Fuel and maintenance entries appear here too, but only once."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="gap-1.5 bg-white">
              <Link href="/fuel/new">Log fuel</Link>
            </Button>
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/expenses/new">
                <Plus className="size-4" /> Add expense
              </Link>
            </Button>
          </div>
        }
      />

      <ExpenseFilters
        initial={{
          q: filters.q ?? "",
          vehicleId: filters.vehicleId ?? "",
          categoryId: filters.categoryId ?? "",
          range: filters.range ?? "ALL_TIME",
          from: filters.from ?? "",
          to: filters.to ?? "",
          sort: filters.sort ?? "date_desc",
          perPage: String(result.perPage),
        }}
        vehicles={vehicles.map((v) => ({ id: v.id, name: v.name }))}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        exportHref={exportHref}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-mint-100 p-4 ring-1 ring-mint-200/60">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-brand/70">
            Total shown
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {formatMoney(BigInt(result.totalMinor), settings.baseCurrency, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-brand/70">{result.rangeLabel}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Records
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">{result.total}</p>
          <p className="mt-0.5 text-[11px] text-slate-soft">
            Matching your current filters
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
            Average
          </p>
          <p className="numeric mt-1 text-xl font-semibold text-ink">
            {result.total > 0
              ? formatMoney(
                  BigInt(
                    Math.round(
                      Number(result.totalMinor) / result.total,
                    ).toString(),
                  ),
                  settings.baseCurrency,
                )
              : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-soft">Per matching record</p>
        </div>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="size-5" />}
          title="No expenses match these filters"
          description="Try widening the date range, clearing the search, or record a new expense."
          action={
            <Button asChild className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
              <Link href="/expenses/new">
                <Plus className="size-4" /> Add expense
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-[10px] uppercase tracking-wide text-slate-soft">
                  <th className="px-4 py-2.5 font-semibold">Date</th>
                  <th className="px-4 py-2.5 font-semibold">Expense</th>
                  <th className="px-4 py-2.5 font-semibold">Vehicle</th>
                  <th className="px-4 py-2.5 font-semibold">Category</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Odometer</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {result.items.map((item) => (
                  <tr key={item.id} className="group hover:bg-mint-50/50">
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-soft">
                      {formatDateOnly(item.occurredOn)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/expenses/${item.id}`}
                        className="flex min-w-0 items-center gap-2"
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              EXPENSE_GROUP_COLORS[item.categoryGroup] ?? "#B9C7D1",
                          }}
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-ink group-hover:text-brand">
                              {item.description || item.categoryName}
                            </span>
                            {item.hasReceipt ? (
                              <Paperclip className="size-3 shrink-0 text-slate-soft" />
                            ) : null}
                          </span>
                          {item.vendor ? (
                            <span className="block truncate text-[11px] text-slate-soft">
                              {item.vendor}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-soft">
                      {item.vehicleName}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge tone="ok" className="bg-canvas text-[10px] text-slate-soft">
                        {EXPENSE_GROUP_LABELS[item.categoryGroup] ?? item.categoryName}
                      </StatusBadge>
                    </td>
                    <td className="numeric px-4 py-2.5 text-right text-xs text-slate-soft">
                      {item.odometerKm !== null
                        ? formatOdometer(item.odometerKm, settings.distanceUnit)
                        : "—"}
                    </td>
                    <td className="numeric px-4 py-2.5 text-right font-semibold text-ink">
                      {formatMoney(BigInt(item.amountMinor), item.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 border-t border-line px-4 py-3 text-xs text-slate-soft sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing {startIndex}–{endIndex} of {result.total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                asChild={result.page > 1}
                variant="outline"
                size="sm"
                className="h-8 gap-1 bg-white"
                disabled={result.page <= 1}
              >
                {result.page > 1 ? (
                  <Link href={pageHref(result.page - 1)}>
                    <ArrowLeft className="size-3.5" /> Previous
                  </Link>
                ) : (
                  <span>
                    <ArrowLeft className="size-3.5" /> Previous
                  </span>
                )}
              </Button>
              <span className="px-1">
                Page {result.page} of {result.pageCount}
              </span>
              <Button
                asChild={result.page < result.pageCount}
                variant="outline"
                size="sm"
                className="h-8 gap-1 bg-white"
                disabled={result.page >= result.pageCount}
              >
                {result.page < result.pageCount ? (
                  <Link href={pageHref(result.page + 1)}>
                    Next <ArrowRight className="size-3.5" />
                  </Link>
                ) : (
                  <span>
                    Next <ArrowRight className="size-3.5" />
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
