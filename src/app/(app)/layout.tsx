import { AppShell } from "@/components/layout/app-shell";
import type { ShellData } from "@/components/layout/types";
import { prisma } from "@/lib/db";
import { getReminders } from "@/lib/server/reminders";
import { getSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, reminders, demoCount] = await Promise.all([
    getSettings(),
    getReminders(),
    prisma.vehicle.count({ where: { isDemo: true } }),
  ]);

  const data: ShellData = {
    ownerName: settings.ownerName,
    demoActive: demoCount > 0,
    overdueCount: reminders.filter((item) => item.status === "overdue").length,
    reminders: reminders.slice(0, 8).map((item) => ({
      id: item.id,
      title: item.title,
      vehicleName: item.vehicleName,
      detail: item.detail,
      status: item.status,
      href: item.href,
    })),
  };

  return <AppShell data={data}>{children}</AppShell>;
}
