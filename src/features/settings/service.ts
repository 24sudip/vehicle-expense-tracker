import "server-only";
import { prisma } from "@/lib/db";
import { deleteUpload } from "@/lib/storage";
import type { SettingsValues } from "./schemas";

export async function updateSettings(values: SettingsValues): Promise<void> {
  const current = await prisma.appSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });

  if (values.baseCurrency !== current.baseCurrency) {
    const expenseCount = await prisma.expense.count();
    if (expenseCount > 0) {
      throw new Error(
        "The currency cannot be changed after financial records exist. Existing amounts would be misread.",
      );
    }
  }

  if (values.defaultVehicleId) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: values.defaultVehicleId },
      select: { id: true, isArchived: true },
    });
    if (!vehicle || vehicle.isArchived) {
      throw new Error("Choose an active vehicle as the default.");
    }
  }

  await prisma.appSettings.update({
    where: { id: 1 },
    data: {
      ownerName: values.ownerName?.trim() || null,
      baseCurrency: values.baseCurrency,
      dateFormat: values.dateFormat,
      distanceUnit: values.distanceUnit,
      fuelEconomyUnit: values.fuelEconomyUnit,
      defaultDashboardRange: values.defaultDashboardRange,
      reminderLeadDays: values.reminderLeadDays,
      reminderLeadKm: values.reminderLeadKm,
      defaultVehicleId: values.defaultVehicleId || null,
    },
  });
}

export async function clearDemoData(): Promise<{
  vehicles: number;
  expenses: number;
}> {
  const demoVehicles = await prisma.vehicle.findMany({
    where: { isDemo: true },
    select: {
      id: true,
      photoPath: true,
      expenses: {
        select: {
          id: true,
          attachments: { select: { storageKey: true } },
          componentReplacements: { select: { id: true } },
        },
      },
    },
  });

  if (demoVehicles.length === 0) {
    throw new Error("There is no demo data to clear.");
  }

  const vehicleIds = demoVehicles.map((vehicle) => vehicle.id);
  const expenseIds = demoVehicles.flatMap((vehicle) =>
    vehicle.expenses.map((expense) => expense.id),
  );
  const fileKeys: string[] = [];
  for (const vehicle of demoVehicles) {
    if (vehicle.photoPath) fileKeys.push(vehicle.photoPath);
    for (const expense of vehicle.expenses) {
      for (const attachment of expense.attachments) {
        fileKeys.push(attachment.storageKey);
      }
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.componentReplacement.deleteMany({
      where: { vehicleId: { in: vehicleIds } },
    });
    await tx.expense.deleteMany({ where: { vehicleId: { in: vehicleIds } } });
    await tx.vehicle.deleteMany({ where: { id: { in: vehicleIds } } });

    const settings = await tx.appSettings.findUnique({ where: { id: 1 } });
    if (settings) {
      const replacement =
        settings.defaultVehicleId &&
        vehicleIds.includes(settings.defaultVehicleId)
          ? await tx.vehicle.findFirst({
              where: { isArchived: false },
              select: { id: true },
              orderBy: { createdAt: "asc" },
            })
          : null;
      await tx.appSettings.update({
        where: { id: 1 },
        data: {
          demoSeededAt: null,
          ...(settings.defaultVehicleId &&
          vehicleIds.includes(settings.defaultVehicleId)
            ? { defaultVehicleId: replacement?.id ?? null }
            : {}),
        },
      });
    }
  });

  await Promise.all(fileKeys.map((key) => deleteUpload(key)));

  return { vehicles: demoVehicles.length, expenses: expenseIds.length };
}
