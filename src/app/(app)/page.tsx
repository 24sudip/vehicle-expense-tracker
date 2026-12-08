import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarClock,
  Car,
  Fuel,
  Gauge,
  Plus,
  ReceiptText,
  Wallet,
  Wrench,
} from "lucide-react";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { VehicleIllustration } from "@/components/shared/vehicle-illustration";
import { ScenicBanner } from "@/components/shared/scenic-banner";
import { Button } from "@/components/ui/button";
import { formatDateOnly, toDateInput, todayDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import {
  formatDistance,
  formatFuelEconomy,
  formatOdometer,
} from "@/lib/units";
import { EXPENSE_GROUP_COLORS } from "@/lib/constants";
import { getDashboardData } from "@/features/dashboard/queries";
import { MetricCard } from "@/features/dashboard/components/metric-card";
import { VehicleCard } from "@/features/dashboard/components/vehicle-card";
import { ExpenseDonut } from "@/features/dashboard/components/expense-donut";
import { SpendingTrend } from "@/features/dashboard/components/spending-trend";
import { QuickExpenseForm } from "@/features/dashboard/components/quick-expense-form";
import { PeriodFilter } from "@/features/dashboard/components/period-filter";

export const metadata = { title: "Dashboard" };

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const data = await getDashboardData(params);
  const currency = data.currency;
  const totalMinor = BigInt(data.metrics.totalExpensesMinor);
  const previousMinor = BigInt(data.metrics.previousExpensesMinor);
  const change = data.metrics.expenseChangePct;
  const today = todayDateOnly();

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-mint-100 ring-1 ring-mint-200/70">
        <ScenicBanner className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-mint-50/97 via-mint-50/80 to-transparent" />
        <div className="relative z-10 flex flex-col gap-5 p-6 sm:p-8 lg:max-w-[640px]">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="ok" className="bg-white/80 backdrop-blur">
              <Fuel className="mr-1 size-3" /> Vehicle ledger
            </StatusBadge>
            {data.demoActive ? (
              <StatusBadge tone="demo" className="bg-white/80 backdrop-blur">
                Demo data loaded
              </StatusBadge>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand/60">
              {data.range.label}
            </p>
            <h1 className="text-balance text-2xl font-semibold leading-tight text-ink sm:text-[32px]">
              {greeting()}
              {data.ownerName ? `, ${data.ownerName.split(" ")[0]}` : ""}.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-slate-soft">
              Here is how your garage is doing. Every figure below comes from the
              expenses, fuel fills and services you have recorded.
            </p>
          </div>
          <PeriodFilter
            preset={data.preset}
            from={toDateInput(data.range.from)}
            to={toDateInput(data.range.to)}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-brand/70">
            <CalendarClock className="size-3.5" />
            {formatDateOnly(data.range.from)} to{" "}
            {formatDateOnly(data.range.to)}
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Total expenses"
          value={formatMoney(totalMinor, currency, { compact: totalMinor > 999_999_00n })}
          icon={<Wallet className="size-4" />}
          tone="mint"
          delta={
            <span className="flex items-center gap-1">
              {change === null ? (
                "No prior period data"
              ) : (
                <>
                  {change >= 0 ? (
                    <ArrowUpRight className="size-3.5" />
                  ) : (
                    <ArrowDownRight className="size-3.5" />
                  )}
                  {Math.abs(change).toFixed(1)}% vs previous period
                </>
              )}
            </span>
          }
          hint={`${data.metrics.expenseCount} expense${data.metrics.expenseCount === 1 ? "" : "s"} recorded`}
        />
        <MetricCard
          label="Distance"
          value={formatDistance(data.metrics.totalDistanceKm, data.distanceUnit)}
          icon={<Gauge className="size-4" />}
          tone="sky"
          hint="From recorded odometer readings"
        />
        <MetricCard
          label="Avg. monthly"
          value={formatMoney(BigInt(data.metrics.averageMonthlyMinor), currency, {
            compact: true,
          })}
          icon={<CalendarClock className="size-4" />}
          tone="lavender"
          hint="Normalized over the selected period"
        />
        <MetricCard
          label="Fuel efficiency"
          value={
            data.metrics.averageFuelEfficiency
              ? formatFuelEconomy(
                  data.metrics.averageFuelEfficiency,
                  data.fuelEconomyUnit,
                )
              : "\u2014"
          }
          icon={<Fuel className="size-4" />}
          tone="peach"
          hint={
            data.metrics.averageFuelEfficiency
              ? "Full-tank segments only"
              : "Needs two full-tank fills"
          }
        />
        <MetricCard
          label="Vehicles"
          value={data.metrics.vehicleCount}
          icon={<Car className="size-4" />}
          tone="white"
          hint={data.metrics.vehicleCount === 0 ? "Add your first vehicle" : "Active in your garage"}
        />
        <MetricCard
          label="Needs attention"
          value={data.metrics.upcomingMaintenance}
          icon={<BellRing className="size-4" />}
          tone="deep"
          hint="Overdue or due-soon reminders"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="My vehicles"
          description="A quick look at every active vehicle in your garage."
          action={
            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-brand hover:bg-mint-50">
              <Link href="/vehicles">
                View garage <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        >
          {data.vehicles.length === 0 ? (
            <EmptyState
              icon={<Car className="size-5" />}
              title="No vehicles yet"
              description="Add a car, bike or scooter to start tracking expenses."
              action={
                <Button asChild size="sm" className="bg-brand text-white hover:bg-brand-deep">
                  <Link href="/vehicles/new">
                    <Plus className="size-4" /> Add vehicle
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="hide-scrollbar -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-1">
              {data.vehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  currency={currency}
                  distanceUnit={data.distanceUnit}
                />
              ))}
              <Link
                href="/vehicles/new"
                className="flex w-[168px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-mint-50/40 p-4 text-center transition-colors hover:border-mint-200 hover:bg-mint-50"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand ring-1 ring-line">
                  <Plus className="size-5" />
                </span>
                <span className="text-xs font-semibold text-ink">Add vehicle</span>
                <span className="text-[10px] text-slate-soft">Car, bike or scooter</span>
              </Link>
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Expense breakdown"
          description="Where the money went in this period."
          action={
            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-brand hover:bg-mint-50">
              <Link href="/reports?type=category-wise">
                Details <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        >
          <ExpenseDonut
            slices={data.slices}
            totalMinor={data.metrics.totalExpensesMinor}
            currency={currency}
          />
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Recent expenses"
          description="The latest records in the selected period."
          action={
            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-brand hover:bg-mint-50">
              <Link href="/expenses">
                All expenses <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        >
          {data.recent.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="size-5" />}
              title="No expenses in this period"
              description="Try a wider date range or add a new expense."
              action={
                <Button asChild size="sm" className="bg-brand text-white hover:bg-brand-deep">
                  <Link href="/expenses/new">Add expense</Link>
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wide text-slate-soft">
                    <th className="pb-2 pr-3 font-medium">Date</th>
                    <th className="pb-2 pr-3 font-medium">Expense</th>
                    <th className="pb-2 pr-3 font-medium">Vehicle</th>
                    <th className="pb-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/80">
                  {data.recent.map((expense) => (
                    <tr key={expense.id} className="group">
                      <td className="py-2.5 pr-3 text-xs text-slate-soft">
                        {formatDateOnly(expense.occurredOn, "dd MMM")}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/expenses/${expense.id}`}
                          className="flex min-w-0 items-center gap-2 hover:text-brand"
                        >
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                EXPENSE_GROUP_COLORS[expense.categoryGroup] ?? "#B9C7D1",
                            }}
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-ink group-hover:text-brand">
                              {expense.description || expense.categoryName}
                            </span>
                            <span className="block truncate text-[11px] text-slate-soft">
                              {expense.categoryName}
                              {expense.odometerKm !== null
                                ? ` · ${formatOdometer(expense.odometerKm, data.distanceUnit)}`
                                : ""}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-soft">{expense.vehicleName}</td>
                      <td className="numeric py-2.5 text-right text-sm font-semibold text-ink">
                        {formatMoney(BigInt(expense.amountMinor), currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Quick expense"
          description="Log a small cost without opening the full form."
        >
          <QuickExpenseForm
            vehicles={data.quick.vehicles}
            categories={data.quick.categories}
            today={toDateInput(today)}
            defaultVehicleId={data.quick.defaultVehicleId}
            currency={currency}
          />
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Spending trend"
          description="Total recorded expenses over the selected period."
          action={
            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-brand hover:bg-mint-50">
              <Link href="/reports">
                Reports <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        >
          <SpendingTrend
            points={data.trend.points}
            granularity={data.trend.granularity}
            currency={currency}
          />
        </SectionCard>

        <SectionCard
          className="xl:col-span-4"
          title="Upcoming maintenance"
          description="Derived from service schedules and expiry dates."
          action={
            <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-brand hover:bg-mint-50">
              <Link href="/reminders">
                All <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        >
          {data.reminders.length === 0 ? (
            <div className="flex h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-mint-50/50 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-white text-brand ring-1 ring-line">
                <Wrench className="size-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-ink">Nothing due</p>
                <p className="mt-0.5 text-xs text-slate-soft">
                  Your schedules and expiry dates are up to date.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-2">
              {data.reminders.slice(0, 5).map((reminder) => (
                <li key={reminder.id}>
                  <Link
                    href={reminder.href}
                    className="flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-mint-50"
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas text-brand">
                      {reminder.status === "overdue" ? (
                        <BellRing className="size-4" />
                      ) : (
                        <Wrench className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink">
                          {reminder.title}
                        </span>
                        <StatusBadge
                          tone={
                            reminder.status === "overdue"
                              ? "overdue"
                              : reminder.status === "soon"
                                ? "soon"
                                : "upcoming"
                          }
                        >
                          {reminder.status === "overdue"
                            ? "Overdue"
                            : reminder.status === "soon"
                              ? "Due soon"
                              : "Upcoming"}
                        </StatusBadge>
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-soft">
                        {reminder.vehicleName} · {reminder.detail}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 rounded-2xl bg-brand p-5 text-white ring-1 ring-brand-deep sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-mint-200">
            <VehicleIllustration kind="SUV" className="size-10 rounded-lg" />
          </span>
          <div>
            <p className="text-sm font-semibold">Keep your ledger complete</p>
            <p className="mt-0.5 max-w-xl text-xs text-mint-200/75">
              Record fuel at every fill-up so mileage stays accurate. Partial fills
              are fine — the app only reports efficiency from full-tank segments.
            </p>
          </div>
        </div>
        <Button asChild className="bg-mint-200 text-brand hover:bg-mint-100">
          <Link href="/fuel/new">
            <Fuel className="size-4" /> Log fuel
          </Link>
        </Button>
      </div>

      <p className="text-center text-[11px] text-slate-soft">
        Previous period total: {formatMoney(previousMinor, currency)} ·{" "}
        <Link href="/settings" className="underline-offset-2 hover:text-brand hover:underline">
          Change dashboard defaults
        </Link>
      </p>
    </div>
  );
}
