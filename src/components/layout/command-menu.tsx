"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Car,
  Fuel,
  LayoutDashboard,
  Loader2,
  ReceiptText,
  Search,
  Settings,
  Wrench,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { formatMoney } from "@/lib/money";

type SearchVehicle = { id: string; name: string; subtitle: string };
type SearchExpense = {
  id: string;
  title: string;
  subtitle: string;
  amountMinor: string;
  currency: string;
};

type SearchResponse = {
  vehicles: SearchVehicle[];
  expenses: SearchExpense[];
};

const PAGES = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vehicles", label: "My Vehicles", icon: Car },
  { href: "/expenses", label: "All Expenses", icon: ReceiptText },
  { href: "/fuel", label: "Fuel & Mileage", icon: Fuel },
  { href: "/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function CommandMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [resultState, setResultState] = React.useState<{
    query: string;
    results: SearchResponse;
  }>({ query: "", results: { vehicles: [], expenses: [] } });

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as SearchResponse;
        if (!cancelled) setResultState({ query: trimmed, results: data });
      } catch {
        if (!cancelled) {
          setResultState({ query: trimmed, results: { vehicles: [], expenses: [] } });
        }
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  function go(href: string) {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  }

  const filteredPages = PAGES.filter((page) =>
    page.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery.length >= 2 && resultState.query !== trimmedQuery;
  const activeResults: SearchResponse =
    resultState.query === trimmedQuery && trimmedQuery.length >= 2
      ? resultState.results
      : { vehicles: [], expenses: [] };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search DriveLedger"
      description="Search pages, vehicles and expenses"
    >
      <CommandInput
        placeholder="Search vehicles, expenses, pages…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isSearching ? (
            <span className="flex items-center justify-center gap-2 text-sm text-slate-soft">
              <Loader2 className="size-4 animate-spin" /> Searching…
            </span>
          ) : query.trim().length < 2 ? (
            "Type at least two characters to search."
          ) : (
            "No matching records."
          )}
        </CommandEmpty>

        {filteredPages.length > 0 ? (
          <CommandGroup heading="Pages">
            {filteredPages.map((page) => (
              <CommandItem key={page.href} value={page.label} onSelect={() => go(page.href)}>
                <page.icon className="size-4 text-slate-soft" />
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}

        {activeResults.vehicles.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Vehicles">
              {activeResults.vehicles.map((vehicle) => (
                <CommandItem
                  key={vehicle.id}
                  value={`vehicle-${vehicle.name}`}
                  onSelect={() => go(`/vehicles/${vehicle.id}`)}
                >
                  <Car className="size-4 text-slate-soft" />
                  <div className="flex flex-col">
                    <span>{vehicle.name}</span>
                    <span className="text-xs text-slate-soft">{vehicle.subtitle}</span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}

        {activeResults.expenses.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Expenses">
              {activeResults.expenses.map((expense) => (
                <CommandItem
                  key={expense.id}
                  value={`expense-${expense.title}-${expense.id}`}
                  onSelect={() => go(`/expenses/${expense.id}`)}
                >
                  <ReceiptText className="size-4 text-slate-soft" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{expense.title}</span>
                    <span className="text-xs text-slate-soft">{expense.subtitle}</span>
                  </div>
                  <span className="text-xs font-medium text-ink">
                    {formatMoney(BigInt(expense.amountMinor), expense.currency)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}
      </CommandList>
      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11px] text-slate-soft">
        <span>Press Enter to open</span>
        <span className="flex items-center gap-1">
          <Search className="size-3" /> Local search
        </span>
      </div>
    </CommandDialog>
  );
}
