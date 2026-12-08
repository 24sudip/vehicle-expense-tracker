"use client";

import Link from "next/link";
import { Bell, CalendarClock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { StatusBadge } from "@/components/shared/status-badge";
import type { ShellReminder } from "./types";

const TONE = {
  overdue: "overdue",
  soon: "soon",
  upcoming: "upcoming",
} as const;

export function NotificationMenu({
  reminders,
  overdueCount,
}: {
  reminders: ShellReminder[];
  overdueCount: number;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-full text-slate-soft hover:bg-mint-100 hover:text-brand"
          aria-label={
            overdueCount > 0
              ? `Notifications, ${overdueCount} overdue`
              : "Notifications"
          }
        >
          <Bell className="size-[18px]" />
          {overdueCount > 0 ? (
            <span className="absolute right-1.5 top-1.5 flex size-2 rounded-full bg-[#DC5A5A] ring-2 ring-white" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-ink">Reminders</p>
            <p className="text-xs text-slate-soft">
              {reminders.length} active item{reminders.length === 1 ? "" : "s"}
            </p>
          </div>
          <CalendarClock className="size-4 text-slate-soft" />
        </div>
        <div className="max-h-[320px] overflow-y-auto">
          {reminders.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-soft">
              Nothing due. Your vehicles are up to date.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {reminders.slice(0, 5).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-mint-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">{item.title}</span>
                      <StatusBadge tone={TONE[item.status]}>
                        {item.status === "overdue"
                          ? "Overdue"
                          : item.status === "soon"
                            ? "Due soon"
                            : "Upcoming"}
                      </StatusBadge>
                    </div>
                    <span className="text-xs text-slate-soft">
                      {item.vehicleName} · {item.detail}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-line p-2">
          <Button asChild variant="ghost" className="w-full justify-between text-sm text-brand hover:bg-mint-50">
            <Link href="/reminders">
              View all reminders <ChevronRight className="size-4" />
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
