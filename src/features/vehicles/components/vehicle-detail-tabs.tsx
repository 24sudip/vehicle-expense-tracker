"use client";

import Link from "next/link";
import { Fuel, Gauge, ReceiptText, Wrench } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDateOnly } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatOdometer } from "@/lib/units";
import { FILL_TYPE_LABELS, MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import type { VehicleDetail, VehicleDetailExpense } from "../queries";

function ExpenseRow({
  expense,
  currency,
  distanceUnit,
  dateFormat,
}: {
  expense: VehicleDetailExpense;
  currency: string;
  distanceUnit: "KM" | "MI";
  dateFormat: string;
}) {
  return (
    <li>
      <Link
        href={`/expenses/${expense.id}`}
        className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-mint-50"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas text-brand">
          {expense.kind === "fuel" ? (
            <Fuel className="size-4" />
          ) : expense.kind === "maintenance" ? (
            <Wrench className="size-4" />
          ) : (
            <ReceiptText className="size-4" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium text-ink">
              {expense.description || expense.categoryName}
            </span>
            <span className="numeric shrink-0 text-sm font-semibold text-ink">
              {formatMoney(BigInt(expense.amountMinor), currency)}
            </span>
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-soft">
            <span>{formatDateOnly(expense.occurredOn, dateFormat)}</span>
            <span>· {expense.categoryName}</span>
            {expense.kind === "fuel" && expense.quantity != null ? (
              <span>
                · {expense.quantity} {expense.fuelUnit ?? "L"}{" "}
                {expense.fillType ? `(${FILL_TYPE_LABELS[expense.fillType]})` : ""}
              </span>
            ) : null}
            {expense.kind === "maintenance" && expense.serviceType ? (
              <span>
                ·{" "}
                {MAINTENANCE_TYPE_LABELS[expense.serviceType] ?? expense.serviceType}
              </span>
            ) : null}
            {expense.odometerKm !== null ? (
              <span>· {formatOdometer(expense.odometerKm, distanceUnit)}</span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function VehicleDetailTabs({
  vehicle,
}: {
  vehicle: VehicleDetail;
}) {
  const currency = vehicle.currency;
  const distanceUnit = vehicle.distanceUnit;
  const dateFormat = vehicle.dateFormat;

  return (
    <Tabs defaultValue="expenses" className="gap-4">
      <TabsList className="flex-wrap">
        <TabsTrigger value="expenses">
          Expenses <span className="ml-1 text-[10px] opacity-60">{vehicle.expenses.length}</span>
        </TabsTrigger>
        <TabsTrigger value="fuel">
          Fuel <span className="ml-1 text-[10px] opacity-60">{vehicle.fuelEntries.length}</span>
        </TabsTrigger>
        <TabsTrigger value="maintenance">
          Maintenance{" "}
          <span className="ml-1 text-[10px] opacity-60">
            {vehicle.maintenanceEntries.length}
          </span>
        </TabsTrigger>
        <TabsTrigger value="odometer">Odometer</TabsTrigger>
        <TabsTrigger value="schedules">Schedules</TabsTrigger>
        <TabsTrigger value="components">Components</TabsTrigger>
      </TabsList>

      <TabsContent value="expenses">
        <div className="rounded-2xl bg-white p-2 ring-1 ring-line sm:p-4">
          {vehicle.expenses.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="size-5" />}
              title="No expenses yet"
              description="Every fuel fill, service and running cost for this vehicle will appear here."
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {vehicle.expenses.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  currency={currency}
                  distanceUnit={distanceUnit}
                  dateFormat={dateFormat}
                />
              ))}
            </ul>
          )}
        </div>
      </TabsContent>

      <TabsContent value="fuel">
        <div className="rounded-2xl bg-white p-2 ring-1 ring-line sm:p-4">
          {vehicle.fuelEntries.length === 0 ? (
            <EmptyState
              icon={<Fuel className="size-5" />}
              title="No fuel records"
              description="Log full-tank fills to unlock reliable mileage tracking for this vehicle."
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {vehicle.fuelEntries.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  currency={currency}
                  distanceUnit={distanceUnit}
                  dateFormat={dateFormat}
                />
              ))}
            </ul>
          )}
        </div>
      </TabsContent>

      <TabsContent value="maintenance">
        <div className="rounded-2xl bg-white p-2 ring-1 ring-line sm:p-4">
          {vehicle.maintenanceEntries.length === 0 ? (
            <EmptyState
              icon={<Wrench className="size-5" />}
              title="No maintenance records"
              description="Service visits, repairs and part replacements will be listed here."
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {vehicle.maintenanceEntries.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  currency={currency}
                  distanceUnit={distanceUnit}
                  dateFormat={dateFormat}
                />
              ))}
            </ul>
          )}
        </div>
      </TabsContent>

      <TabsContent value="odometer">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          {vehicle.odometerHistory.length === 0 ? (
            <EmptyState
              icon={<Gauge className="size-5" />}
              title="No odometer readings"
              description="Add a reading to start building a distance history."
            />
          ) : (
            <ol className="relative space-y-4 border-l border-line pl-5">
              {vehicle.odometerHistory.map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-white bg-brand" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="numeric text-sm font-semibold text-ink">
                      {formatOdometer(entry.readingKm, distanceUnit)}
                    </span>
                    <StatusBadge tone={entry.kind === "CORRECTION" ? "soon" : "ok"}>
                      {entry.kind === "CORRECTION"
                        ? "Correction"
                        : entry.kind === "EXPENSE"
                          ? "Expense"
                          : "Manual"}
                    </StatusBadge>
                    <span className="text-[11px] text-slate-soft">
                      {formatDateOnly(entry.date, dateFormat)}
                    </span>
                  </div>
                  {entry.note ? (
                    <p className="mt-0.5 text-[11px] text-slate-soft">{entry.note}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </TabsContent>

      <TabsContent value="schedules">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          {vehicle.schedules.length === 0 ? (
            <EmptyState
              icon={<Wrench className="size-5" />}
              title="No service schedules"
              description="Create a schedule to get derived reminders for this vehicle."
              action={
                <Link
                  href={`/maintenance/schedules/new?vehicleId=${vehicle.id}`}
                  className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-deep"
                >
                  Add schedule
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {vehicle.schedules.map((schedule) => (
                <li key={schedule.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                      {schedule.name}
                      {schedule.status !== "none" ? (
                        <StatusBadge
                          tone={
                            schedule.status === "overdue"
                              ? "overdue"
                              : schedule.status === "soon"
                                ? "soon"
                                : "upcoming"
                          }
                        >
                          {schedule.status === "overdue"
                            ? "Overdue"
                            : schedule.status === "soon"
                              ? "Due soon"
                              : "Upcoming"}
                        </StatusBadge>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-soft">{schedule.detail}</p>
                  </div>
                  <div className="shrink-0 text-right text-[11px] text-slate-soft">
                    {schedule.intervalKm ? (
                      <p>{formatOdometer(schedule.intervalKm, distanceUnit)} interval</p>
                    ) : null}
                    {schedule.intervalMonths ? <p>{schedule.intervalMonths} month interval</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </TabsContent>

      <TabsContent value="components">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
          {vehicle.components.length === 0 ? (
            <EmptyState
              icon={<Wrench className="size-5" />}
              title="No component history"
              description="Tires, batteries and other replaced parts will be tracked here."
            />
          ) : (
            <ul className="divide-y divide-line/70">
              {vehicle.components.map((replacement) => (
                <li key={replacement.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{replacement.componentName}</p>
                    <p className="mt-0.5 text-[11px] text-slate-soft">
                      {formatDateOnly(replacement.replacedOn, dateFormat)} ·{" "}
                      {formatOdometer(replacement.odometerKm, distanceUnit)}
                      {replacement.brand ? ` · ${replacement.brand}` : ""}
                      {replacement.modelSpec ? ` ${replacement.modelSpec}` : ""}
                    </p>
                    {replacement.warrantyExpiresOn ? (
                      <p className="mt-0.5 text-[11px] text-slate-soft">
                        Warranty until {formatDateOnly(replacement.warrantyExpiresOn, dateFormat)}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    {replacement.costMinor ? (
                      <p className="numeric text-sm font-semibold text-ink">
                        {formatMoney(BigInt(replacement.costMinor), currency)}
                      </p>
                    ) : null}
                    <p className="text-[10px] text-slate-soft">{replacement.costNote}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
