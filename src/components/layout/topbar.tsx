"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Plus, Search, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { NotificationMenu } from "./notification-menu";
import { CommandMenu } from "./command-menu";
import type { ShellData } from "./types";
import { useState } from "react";

const TITLES: Array<{ match: (path: string) => boolean; label: string }> = [
  { match: (p) => p === "/", label: "Dashboard" },
  { match: (p) => p.startsWith("/vehicles"), label: "My Vehicles" },
  { match: (p) => p.startsWith("/expenses"), label: "All Expenses" },
  { match: (p) => p.startsWith("/fuel"), label: "Fuel & Mileage" },
  { match: (p) => p.startsWith("/maintenance"), label: "Maintenance" },
  { match: (p) => p.startsWith("/reminders"), label: "Reminders" },
  { match: (p) => p.startsWith("/reports"), label: "Reports & Analytics" },
  { match: (p) => p.startsWith("/settings"), label: "Settings" },
  { match: (p) => p.startsWith("/about"), label: "About" },
];

export function Topbar({
  data,
  onMenuClick,
}: {
  data: ShellData;
  onMenuClick: () => void;
}) {
  const pathname = usePathname();
  const [commandOpen, setCommandOpen] = useState(false);
  const title = TITLES.find((item) => item.match(pathname))?.label ?? "DriveLedger";

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full text-slate-soft lg:hidden"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
          >
            <Menu className="size-5" />
          </Button>

          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-semibold text-ink">{title}</p>
            <p className="text-[11px] text-slate-soft">Local workspace</p>
          </div>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="ml-auto flex h-9 w-full max-w-[320px] items-center gap-2 rounded-full border border-line bg-white px-3.5 text-left text-sm text-slate-soft shadow-[0_1px_0_rgba(20,45,61,0.02)] transition-colors hover:border-mint-200 hover:bg-mint-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
            aria-label="Search DriveLedger (Ctrl K)"
          >
            <Search className="size-4 shrink-0" />
            <span className="truncate">Search anything…</span>
            <kbd className="ml-auto hidden rounded border border-line bg-muted px-1.5 py-0.5 text-[10px] font-medium text-slate-soft sm:inline">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-1">
            {data.demoActive ? (
              <StatusBadge tone="demo" className="hidden md:inline-flex">
                Demo data
              </StatusBadge>
            ) : null}
            <NotificationMenu
              reminders={data.reminders}
              overdueCount={data.overdueCount}
            />
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-slate-soft hover:bg-mint-100 hover:text-brand"
            >
              <Link href="/settings" aria-label="Settings">
                <Settings className="size-[18px]" />
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="ml-1 hidden h-9 gap-1.5 rounded-full bg-brand px-3.5 text-white hover:bg-brand-deep xl:inline-flex"
            >
              <Link href="/expenses/new">
                <Plus className="size-4" /> Add expense
              </Link>
            </Button>
          </div>
        </div>
      </header>
      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
