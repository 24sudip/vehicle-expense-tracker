import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  mint: "bg-mint-100 ring-mint-200/60",
  sky: "bg-sky-100 ring-[#CBE4F6]",
  lavender: "bg-lavender-100 ring-[#DFCFF7]",
  peach: "bg-peach-100 ring-[#F8D9B7]",
  white: "bg-white ring-line",
  deep: "bg-brand text-white ring-brand-deep",
} as const;

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = "white",
  delta,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
  tone?: keyof typeof TONES;
  delta?: ReactNode;
}) {
  const dark = tone === "deep";
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col justify-between gap-4 rounded-2xl p-4 ring-1 card-hover",
        TONES[tone],
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.12em]",
            dark ? "text-mint-200/70" : "text-slate-soft",
          )}
        >
          {label}
        </p>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full",
            dark ? "bg-white/10 text-mint-200" : "bg-white/80 text-brand",
          )}
        >
          {icon}
        </span>
      </div>
      <div className="space-y-1">
        <p
          className={cn(
            "numeric truncate text-xl font-semibold leading-tight tracking-tight sm:text-[22px]",
            dark ? "text-white" : "text-ink",
          )}
        >
          {value}
        </p>
        {delta ? (
          <div className={cn("text-[11px]", dark ? "text-mint-200/75" : "text-slate-soft")}>
            {delta}
          </div>
        ) : null}
        {hint ? (
          <div className={cn("text-[11px]", dark ? "text-mint-200/60" : "text-slate-soft")}>
            {hint}
          </div>
        ) : null}
      </div>
    </div>
  );
}
