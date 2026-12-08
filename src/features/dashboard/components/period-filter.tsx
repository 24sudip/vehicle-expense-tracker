"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarRange, SlidersHorizontal } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PERIOD_PRESETS } from "@/lib/dates";

export function PeriodFilter({
  preset,
  from,
  to,
}: {
  preset: string;
  from: string;
  to: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [customOpen, setCustomOpen] = useState(preset === "CUSTOM");
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function applyRange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", value);
    if (value !== "CUSTOM") {
      params.delete("from");
      params.delete("to");
    }
    setCustomOpen(value === "CUSTOM");
    if (value === "CUSTOM") {
      params.set("from", customFrom);
      params.set("to", customTo);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-black/5 backdrop-blur">
          <CalendarRange className="size-4 text-brand" />
          <Select value={preset} onValueChange={applyRange}>
            <SelectTrigger
              className="h-7 w-[150px] border-0 bg-transparent px-0 text-xs font-semibold text-ink shadow-none focus-visible:ring-0"
              aria-label="Dashboard period"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              {PERIOD_PRESETS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="text-xs font-medium text-brand/70">
          {preset === "CUSTOM" ? "Custom range" : "Period"}
        </span>
      </div>

      {customOpen ? (
        <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-white/90 p-2.5 shadow-sm ring-1 ring-black/5 backdrop-blur">
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft" htmlFor="dash-from">
              From
            </label>
            <Input
              id="dash-from"
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
              className="h-8 w-[145px] bg-white text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft" htmlFor="dash-to">
              To
            </label>
            <Input
              id="dash-to"
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              className="h-8 w-[145px] bg-white text-xs"
            />
          </div>
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-brand text-white hover:bg-brand-deep"
            onClick={() => applyRange("CUSTOM")}
          >
            <SlidersHorizontal className="size-3.5" /> Apply
          </Button>
        </div>
      ) : null}
    </div>
  );
}
