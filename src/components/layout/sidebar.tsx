"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellRing,
  Car,
  ChartNoAxesColumnIncreasing,
  CirclePlus,
  Fuel,
  Info,
  LayoutDashboard,
  LockKeyhole,
  ReceiptText,
  Settings,
  Wrench,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ICONS = {
  LayoutDashboard,
  Car,
  ReceiptText,
  Fuel,
  Wrench,
  BellRing,
  ChartNoAxesColumnIncreasing,
  Settings,
  Info,
} as const;

const NAV = [
  { href: "/", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/vehicles", label: "My Vehicles", icon: "Car" },
  { href: "/expenses", label: "All Expenses", icon: "ReceiptText" },
  { href: "/fuel", label: "Fuel & Mileage", icon: "Fuel" },
  { href: "/maintenance", label: "Maintenance", icon: "Wrench" },
  { href: "/reminders", label: "Reminders", icon: "BellRing" },
  { href: "/reports", label: "Reports & Analytics", icon: "ChartNoAxesColumnIncreasing" },
  { href: "/settings", label: "Settings", icon: "Settings" },
  { href: "/about", label: "About", icon: "Info" },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-brand text-sidebar-foreground">
      <div className="px-5 pb-5 pt-6">
        <Link href="/" onClick={onNavigate} className="focus-ring rounded-lg" aria-label="DriveLedger dashboard">
          <BrandMark />
        </Link>
      </div>

      <div className="px-4">
        <Button
          asChild
          className="h-10 w-full justify-start gap-2 rounded-xl bg-mint-200 text-brand shadow-none hover:bg-mint-100"
        >
          <Link href="/expenses/new" onClick={onNavigate}>
            <CirclePlus className="size-4" />
            Add expense
          </Link>
        </Button>
      </div>

      <nav className="mt-6 flex-1 overflow-y-auto px-3" aria-label="Main navigation">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-200/50">
          Workspace
        </p>
        <ul className="space-y-1">
          {NAV.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-200/60",
                    active
                      ? "bg-mint-200 text-brand shadow-[0_8px_20px_-14px_rgba(0,0,0,0.8)]"
                      : "text-mint-100/80 hover:bg-white/8 hover:text-white",
                  )}
                >
                  <Icon className={cn("size-[18px]", active ? "text-brand" : "text-mint-200/70")} />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-4 space-y-3 px-4 pb-5">
        <div className="relative overflow-hidden rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
          <svg viewBox="0 0 220 96" className="h-20 w-full" aria-hidden="true">
            <path d="M0 74 C 40 56, 70 66, 100 64 C 140 61, 170 50, 220 60 L220 96 L0 96 Z" fill="#0B3D45" opacity="0.55" />
            <path d="M0 82 C 50 70, 90 78, 130 76 C 165 74, 190 68, 220 74 L220 96 L0 96 Z" fill="#0B3D45" opacity="0.8" />
            <path d="M80 68 L84 58 C 85 55, 88 53, 91 52 L100 51 L106 46 L118 46 L124 51 L132 53 C 136 54, 139 57, 140 61 L140 68 Z" fill="#CDEFD7" />
            <circle cx="92" cy="68" r="4" fill="#064E4A" stroke="#E4F5EA" strokeWidth="1.5" />
            <circle cx="128" cy="68" r="4" fill="#064E4A" stroke="#E4F5EA" strokeWidth="1.5" />
            <circle cx="168" cy="24" r="10" fill="#CDEFD7" opacity="0.35" />
            <path d="M24 40 L30 24 L36 40 Z" fill="#CDEFD7" opacity="0.35" />
            <path d="M14 44 L30 28 L46 44 Z" fill="#CDEFD7" opacity="0.25" />
          </svg>
          <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-mint-100/85">
            <LockKeyhole className="size-3.5 text-mint-200" />
            Your data stays on this computer
          </div>
        </div>
        <p className="text-center text-[10px] text-mint-200/40">DriveLedger · v0.1</p>
      </div>
    </div>
  );
}

export function DesktopSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] lg:block">
      <SidebarContent />
    </aside>
  );
}
