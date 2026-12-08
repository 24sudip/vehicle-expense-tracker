"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatMoney } from "@/lib/money";
import type { DashboardSlice } from "../queries";

export function ExpenseDonut({
  slices,
  totalMinor,
  currency,
}: {
  slices: DashboardSlice[];
  totalMinor: string;
  currency: string;
}) {
  const data = slices.filter((slice) => slice.amount > 0);
  if (data.length === 0) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-mint-50/50 text-center">
        <p className="text-sm font-medium text-ink">No spending in this period</p>
        <p className="max-w-[220px] text-xs text-slate-soft">
          Add an expense and the breakdown will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative mx-auto h-[196px] w-full max-w-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="name"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={3}
              strokeWidth={0}
              isAnimationActive={false}
            >
              {data.map((slice) => (
                <Cell key={slice.key} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatMoney(Number(value) * 100, currency)}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #E0EAF0",
                fontSize: 12,
                boxShadow: "0 12px 30px -18px rgba(20,45,61,0.35)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-soft">
            Total
          </span>
          <span className="text-lg font-semibold text-ink">
            {formatMoney(BigInt(totalMinor), currency, { compact: true })}
          </span>
        </div>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {data.map((slice) => (
          <li key={slice.key} className="flex items-center justify-between gap-2 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: slice.color }}
              />
              <span className="truncate text-slate-soft">{slice.name}</span>
            </span>
            <span className="font-medium text-ink">
              {formatMoney(BigInt(slice.amountMinor), currency, { compact: true })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
