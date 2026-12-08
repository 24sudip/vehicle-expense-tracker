"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Download, Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PERIOD_PRESETS, toDateInput } from "@/lib/dates";
import { PAGE_SIZE_OPTIONS, SORT_OPTIONS } from "@/lib/constants";

export type FilterOption = { id: string; name: string };

export function ExpenseFilters({
  vehicles,
  categories,
  initial,
  exportHref,
  showSort = true,
}: {
  vehicles: FilterOption[];
  categories: FilterOption[];
  initial: {
    q: string;
    vehicleId: string;
    categoryId: string;
    range: string;
    from: string;
    to: string;
    sort: string;
    perPage: string;
  };
  exportHref: string;
  showSort?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initial.q);
  const [open, setOpen] = useState(false);

  function update(patch: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    router.push(`/expenses?${params.toString()}`);
  }

  const activeCount = [
    initial.vehicleId,
    initial.categoryId,
    initial.range !== "ALL_TIME" ? initial.range : "",
  ].filter(Boolean).length;

  return (
    <div className="space-y-3 rounded-2xl bg-white p-3 ring-1 ring-line">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <form
          className="relative min-w-0 flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: q.trim() || null });
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-soft" />
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search description, vendor, vehicle or note"
            className="h-9 bg-canvas pr-16 pl-9"
          />
          {q ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                update({ q: null });
              }}
              className="absolute right-12 top-1/2 -translate-y-1/2 rounded p-1 text-slate-soft hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
          <Button
            type="submit"
            size="sm"
            className="absolute right-1 top-1/2 h-7 -translate-y-1/2 bg-brand text-xs text-white hover:bg-brand-deep"
          >
            Search
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 bg-white"
            onClick={() => setOpen((value) => !value)}
          >
            <Filter className="size-4" />
            Filters
            {activeCount > 0 ? (
              <span className="flex size-4 items-center justify-center rounded-full bg-brand text-[10px] text-white">
                {activeCount}
              </span>
            ) : null}
          </Button>
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 bg-white">
            <a href={exportHref} download>
              <Download className="size-4" /> CSV
            </a>
          </Button>
        </div>
      </div>

      {open ? (
        <div className="grid gap-3 rounded-xl bg-canvas p-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
              Vehicle
            </span>
            <Select
              value={initial.vehicleId || "all"}
              onValueChange={(value) =>
                update({ vehicleId: value === "all" ? null : value })
              }
            >
              <SelectTrigger className="h-9 w-full bg-white">
                <SelectValue placeholder="All vehicles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All vehicles</SelectItem>
                {vehicles.map((vehicle) => (
                  <SelectItem key={vehicle.id} value={vehicle.id}>
                    {vehicle.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
              Category
            </span>
            <Select
              value={initial.categoryId || "all"}
              onValueChange={(value) =>
                update({ categoryId: value === "all" ? null : value })
              }
            >
              <SelectTrigger className="h-9 w-full bg-white">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
              Period
            </span>
            <Select
              value={initial.range}
              onValueChange={(value) =>
                update({
                  range: value,
                  ...(value === "CUSTOM"
                    ? {}
                    : { from: null, to: null }),
                })
              }
            >
              <SelectTrigger className="h-9 w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_TIME">All time</SelectItem>
                {PERIOD_PRESETS.filter((item) => item.value !== "ALL_TIME").map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          {showSort ? (
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
                Sort by
              </span>
              <Select
                value={initial.sort}
                onValueChange={(value) => update({ sort: value })}
              >
                <SelectTrigger className="h-9 w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          ) : null}

          {initial.range === "CUSTOM" ? (
            <div className="grid grid-cols-2 gap-2 sm:col-span-2">
              <label className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
                  From
                </span>
                <Input
                  type="date"
                  defaultValue={initial.from}
                  className="h-9 bg-white"
                  onChange={(event) =>
                    update({ range: "CUSTOM", from: event.target.value || null })
                  }
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
                  To
                </span>
                <Input
                  type="date"
                  defaultValue={initial.to}
                  className="h-9 bg-white"
                  onChange={(event) =>
                    update({ range: "CUSTOM", to: event.target.value || null })
                  }
                />
              </label>
            </div>
          ) : null}

          <label className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-soft">
              Rows per page
            </span>
            <Select
              value={initial.perPage}
              onValueChange={(value) => update({ perPage: value })}
            >
              <SelectTrigger className="h-9 w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <div className="flex items-end sm:col-span-2 lg:col-span-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 gap-1.5 text-xs text-slate-soft"
              onClick={() => router.push("/expenses")}
            >
              <X className="size-3.5" /> Reset all filters
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function todayForInput(): string {
  return toDateInput(new Date());
}
