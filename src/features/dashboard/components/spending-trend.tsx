"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/money";

export function SpendingTrend({
  points,
  granularity,
  currency,
}: {
  points: Array<{ label: string; amount: number; amountMinor: string }>;
  granularity: "day" | "week" | "month";
  currency: string;
}) {
  const hasData = points.some((point) => point.amount > 0);
  if (!hasData) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-line bg-mint-50/50 text-center text-sm text-slate-soft">
        No spending recorded in this period yet.
      </div>
    );
  }

  const granularityLabel =
    granularity === "day" ? "Daily" : granularity === "week" ? "Weekly" : "Monthly";

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-soft">
        {granularityLabel} buckets
      </p>
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0B3D45" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#8DC8F0" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#E0EAF0" strokeDasharray="4 6" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#647786" }}
              minTickGap={18}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#647786" }}
              width={54}
              tickFormatter={(value: number) =>
                formatMoney(Number(value) * 100, currency, { compact: true, withSymbol: false })
              }
            />
            <Tooltip
              formatter={(value) => [formatMoney(Number(value) * 100, currency), "Spent"]}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #E0EAF0",
                fontSize: 12,
                boxShadow: "0 12px 30px -18px rgba(20,45,61,0.35)",
              }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#0B3D45"
              strokeWidth={2.4}
              fill="url(#trend-fill)"
              isAnimationActive={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
