"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/money";

export function MonthlyBars({
  points,
  currency,
}: {
  points: Array<{ label: string; amount: number; amountMinor: string }>;
  currency: string;
}) {
  if (points.length === 0) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-line bg-mint-50/50 text-sm text-slate-soft">
        No monthly data in this range.
      </div>
    );
  }
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E0EAF0" strokeDasharray="4 6" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#647786" }}
            minTickGap={8}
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
          <Bar dataKey="amount" fill="#0B3D45" radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FuelLine({
  points,
  unit,
}: {
  points: Array<{ label: string; kmPerLitre: number | null }>;
  unit: "KM_PER_LITRE" | "LITRES_PER_100KM";
}) {
  const data = points.map((point) => ({
    label: point.label,
    value:
      point.kmPerLitre && point.kmPerLitre > 0
        ? unit === "LITRES_PER_100KM"
          ? 100 / point.kmPerLitre
          : point.kmPerLitre
        : null,
  }));
  const hasData = data.some((point) => point.value !== null);

  if (!hasData) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-line bg-mint-50/50 px-6 text-center text-sm text-slate-soft">
        Not enough full-tank segments in this range to chart efficiency.
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E0EAF0" strokeDasharray="4 6" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#647786" }}
            minTickGap={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#647786" }}
            width={46}
            tickFormatter={(value: number) => value.toFixed(1)}
          />
          <Tooltip
            formatter={(value) => [
              unit === "LITRES_PER_100KM"
                ? `${Number(value).toFixed(1)} L/100 km`
                : `${Number(value).toFixed(1)} km/L`,
              "Efficiency",
            ]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E0EAF0",
              fontSize: 12,
              boxShadow: "0 12px 30px -18px rgba(20,45,61,0.35)",
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#8DC8F0"
            strokeWidth={2.6}
            dot={{ r: 2 }}
            connectNulls
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
