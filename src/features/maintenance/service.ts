import "server-only";
import { addMonths } from "date-fns";
import { prisma } from "@/lib/db";
import type { PaymentMethod } from "@/generated/prisma/enums";
import { parseDateOnly } from "@/lib/dates";
import { parseMoneyToMinor } from "@/lib/money";
import { displayToKm } from "@/lib/units";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { getSettings } from "@/lib/server/settings";
import {
  assertOdometerReading,
  recalculateVehicleOdometer,
} from "@/lib/server/odometer";
import type { MaintenanceFormValues, ScheduleFormValues } from "./schemas";

function payment(value: string | undefined): PaymentMethod | null {
  const methods = [
    "CASH",
    "CARD",
    "BKASH",
    "NAGAD",
    "BANK_TRANSFER",
    "MOBILE_WALLET",
    "OTHER",
  ];
  return value && methods.includes(value) ? (value as PaymentMethod) : null;
}

function numberOrNull(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function dateOrNull(value: string | undefined) {
  if (!value?.trim()) return null;
  return parseDateOnly(value);
}

async function prepareMaintenance(input: MaintenanceFormValues) {
  const settings = await getSettings();
  const occurredOn = parseDateOnly(input.occurredOn);
  if (!occurredOn) throw new Error("Choose a valid service date.");

  const amountMinor = parseMoneyToMinor(input.amount, settings.baseCurrency);
  if (amountMinor <= 0n) throw new Error("Cost must be greater than zero.");

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
    select: { id: true, isArchived: true, currentOdometerKm: true },
  });
  if (!vehicle) throw new Error("The selected vehicle no longer exists.");
  if (vehicle.isArchived) {
    throw new Error("Archived vehicles cannot receive new maintenance records.");
  }

  const category = await prisma.expenseCategory.findUnique({
    where: { slug: "maintenance" },
    select: { id: true, isArchived: true },
  });
  if (!category || category.isArchived) {
    throw new Error("The Maintenance category is missing. Restore it in Settings.");
  }

  const odometerDisplay = numberOrNull(input.odometer);
  const odometerKm =
    odometerDisplay !== null
      ? displayToKm(odometerDisplay, settings.distanceUnit)
      : null;
  if (odometerKm !== null && odometerKm < 0) {
    throw new Error("Odometer reading must be zero or greater.");
  }

  let scheduleId: string | null = null;
  let schedule: {
    id: string;
    intervalKm: number | null;
    intervalMonths: number | null;
  } | null = null;
  if (input.scheduleId?.trim()) {
    schedule = await prisma.maintenanceSchedule.findFirst({
      where: { id: input.scheduleId, vehicleId: input.vehicleId },
      select: { id: true, intervalKm: true, intervalMonths: true },
    });
    if (!schedule) throw new Error("That schedule does not belong to this vehicle.");
    scheduleId = schedule.id;
  }

  const nextServiceDate =
    dateOrNull(input.nextServiceDate) ??
    (schedule?.intervalMonths
      ? addMonths(occurredOn, schedule.intervalMonths)
      : null);
  const nextServiceOdometerKm =
    (() => {
      const parsed = numberOrNull(input.nextServiceOdometer);
      return parsed !== null ? displayToKm(parsed, settings.distanceUnit) : null;
    })() ??
    (schedule?.intervalKm
      ? (odometerKm ?? vehicle.currentOdometerKm) + schedule.intervalKm
      : null);

  let componentId: string | null = null;
  if (input.componentId?.trim()) {
    const component = await prisma.component.findUnique({
      where: { id: input.componentId },
      select: { id: true },
    });
    if (!component) throw new Error("Choose a valid component.");
    componentId = component.id;
    if (odometerKm === null) {
      throw new Error("Record the odometer reading when logging a component replacement.");
    }
  }

  return {
    expense: {
      vehicleId: input.vehicleId,
      categoryId: category.id,
      occurredOn,
      amountMinor,
      currency: settings.baseCurrency,
      odometerKm,
      vendor: input.vendor?.trim() || null,
      paymentMethod: payment(input.paymentMethod),
      notes: input.notes?.trim() || null,
      description:
        input.description?.trim() ||
        input.partsReplaced?.trim() ||
        "Maintenance service",
    },
    maintenance: {
      serviceType: input.serviceType,
      technician: input.technician?.trim() || null,
      partsReplaced: input.partsReplaced?.trim() || null,
      warrantyUntil: dateOrNull(input.warrantyUntil),
      warrantyNotes: input.warrantyNotes?.trim() || null,
      nextServiceDate,
      nextServiceOdometerKm,
      scheduleId,
    },
    schedule,
    component:
      componentId && odometerKm !== null
        ? {
            componentId,
            brand: input.componentBrand?.trim() || null,
            modelSpec: input.componentModel?.trim() || null,
            warrantyExpiresOn: numberOrNull(input.componentWarrantyMonths)
              ? addMonths(occurredOn, numberOrNull(input.componentWarrantyMonths) as number)
              : null,
            odometerKm,
          }
        : null,
  };
}

export async function createMaintenanceEntry(
  input: MaintenanceFormValues,
  receiptFile?: File | null,
): Promise<string> {
  const prepared = await prepareMaintenance(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;

  try {
    return await prisma.$transaction(async (tx) => {
      if (prepared.expense.odometerKm !== null) {
        await assertOdometerReading(
          tx,
          prepared.expense.vehicleId,
          prepared.expense.odometerKm,
          prepared.expense.occurredOn,
        );
      }

      const expense = await tx.expense.create({
        data: {
          ...prepared.expense,
          maintenanceRecord: { create: prepared.maintenance },
          attachments: upload
            ? {
                create: {
                  storageKey: upload.storageKey,
                  originalName: upload.originalName,
                  mimeType: upload.mimeType,
                  sizeBytes: upload.sizeBytes,
                },
              }
            : undefined,
        },
        select: { id: true, maintenanceRecord: { select: { id: true } } },
      });

      if (prepared.component && expense.maintenanceRecord) {
        await tx.componentReplacement.create({
          data: {
            vehicleId: prepared.expense.vehicleId,
            componentId: prepared.component.componentId,
            expenseId: expense.id,
            maintenanceRecordId: expense.maintenanceRecord.id,
            replacedOn: prepared.expense.occurredOn,
            odometerKm: prepared.component.odometerKm,
            brand: prepared.component.brand,
            modelSpec: prepared.component.modelSpec,
            warrantyExpiresOn: prepared.component.warrantyExpiresOn,
          },
        });
      }

      if (prepared.schedule) {
        await tx.maintenanceSchedule.update({
          where: { id: prepared.schedule.id },
          data: {
            lastServiceDate: prepared.expense.occurredOn,
            lastServiceOdometerKm: prepared.expense.odometerKm,
            nextDueDate: prepared.maintenance.nextServiceDate,
            nextDueOdometerKm: prepared.maintenance.nextServiceOdometerKm,
          },
        });
      }

      await recalculateVehicleOdometer(tx, prepared.expense.vehicleId);
      return expense.id;
    });
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function updateMaintenanceEntry(
  expenseId: string,
  input: MaintenanceFormValues,
  receiptFile?: File | null,
  removeReceipt?: boolean,
): Promise<void> {
  const existing = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: {
      id: true,
      vehicleId: true,
      maintenanceRecord: { select: { id: true } },
      attachments: { select: { storageKey: true } },
    },
  });
  if (!existing) throw new Error("Maintenance record not found.");
  if (!existing.maintenanceRecord) {
    throw new Error("This expense is not a maintenance record.");
  }

  const prepared = await prepareMaintenance(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;
  const toDelete: string[] = [];

  try {
    await prisma.$transaction(async (tx) => {
      if (prepared.expense.odometerKm !== null) {
        await assertOdometerReading(
          tx,
          prepared.expense.vehicleId,
          prepared.expense.odometerKm,
          prepared.expense.occurredOn,
          { ignoreExpenseId: expenseId },
        );
      }

      if (removeReceipt) {
        await tx.attachment.deleteMany({ where: { expenseId } });
        toDelete.push(...existing.attachments.map((attachment) => attachment.storageKey));
      }
      if (upload) {
        await tx.attachment.deleteMany({ where: { expenseId } });
        toDelete.push(...existing.attachments.map((attachment) => attachment.storageKey));
        await tx.attachment.create({
          data: {
            expenseId,
            storageKey: upload.storageKey,
            originalName: upload.originalName,
            mimeType: upload.mimeType,
            sizeBytes: upload.sizeBytes,
          },
        });
      }

      await tx.expense.update({
        where: { id: expenseId },
        data: prepared.expense,
      });
      await tx.maintenanceRecord.update({
        where: { expenseId },
        data: prepared.maintenance,
      });

      if (prepared.component && existing.maintenanceRecord) {
        await tx.componentReplacement.deleteMany({
          where: { maintenanceRecordId: existing.maintenanceRecord.id },
        });
        await tx.componentReplacement.create({
          data: {
            vehicleId: prepared.expense.vehicleId,
            componentId: prepared.component.componentId,
            expenseId,
            maintenanceRecordId: existing.maintenanceRecord.id,
            replacedOn: prepared.expense.occurredOn,
            odometerKm: prepared.component.odometerKm,
            brand: prepared.component.brand,
            modelSpec: prepared.component.modelSpec,
            warrantyExpiresOn: prepared.component.warrantyExpiresOn,
          },
        });
      }

      await recalculateVehicleOdometer(tx, prepared.expense.vehicleId);
      if (existing.vehicleId !== prepared.expense.vehicleId) {
        await recalculateVehicleOdometer(tx, existing.vehicleId);
      }
    });

    await Promise.all(toDelete.map((key) => deleteUpload(key)));
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function createSchedule(input: ScheduleFormValues): Promise<string> {
  const settings = await getSettings();
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
    select: { id: true, currentOdometerKm: true },
  });
  if (!vehicle) throw new Error("Vehicle not found.");

  const intervalKm = numberOrNull(input.intervalKm);
  const intervalMonths = numberOrNull(input.intervalMonths);
  if (!intervalKm && !intervalMonths) {
    throw new Error("Set at least one interval: distance or time.");
  }

  const lastServiceDate = dateOrNull(input.lastServiceDate);
  const lastServiceOdometerKm = (() => {
    const parsed = numberOrNull(input.lastServiceOdometer);
    return parsed !== null ? displayToKm(parsed, settings.distanceUnit) : null;
  })();

  const nextDueDate =
    dateOrNull(input.nextDueDate) ??
    (lastServiceDate && intervalMonths
      ? addMonths(lastServiceDate, intervalMonths)
      : null);
  const nextDueOdometerKm =
    (() => {
      const parsed = numberOrNull(input.nextDueOdometer);
      return parsed !== null ? displayToKm(parsed, settings.distanceUnit) : null;
    })() ??
    (intervalKm
      ? (lastServiceOdometerKm ?? vehicle.currentOdometerKm) + intervalKm
      : null);

  const schedule = await prisma.maintenanceSchedule.create({
    data: {
      vehicleId: input.vehicleId,
      name: input.name.trim(),
      serviceType: input.serviceType,
      intervalKm: intervalKm ?? null,
      intervalMonths: intervalMonths ?? null,
      lastServiceDate,
      lastServiceOdometerKm,
      nextDueDate,
      nextDueOdometerKm,
      notes: input.notes?.trim() || null,
      isActive: input.isActive === "on" || input.isActive === "true",
    },
    select: { id: true },
  });
  return schedule.id;
}

export async function updateSchedule(
  scheduleId: string,
  input: ScheduleFormValues,
): Promise<void> {
  const settings = await getSettings();
  const existing = await prisma.maintenanceSchedule.findUnique({
    where: { id: scheduleId },
    select: { id: true, vehicleId: true },
  });
  if (!existing) throw new Error("Schedule not found.");

  const intervalKm = numberOrNull(input.intervalKm);
  const intervalMonths = numberOrNull(input.intervalMonths);
  if (!intervalKm && !intervalMonths) {
    throw new Error("Set at least one interval: distance or time.");
  }

  const lastServiceDate = dateOrNull(input.lastServiceDate);
  const lastServiceOdometerKm = (() => {
    const parsed = numberOrNull(input.lastServiceOdometer);
    return parsed !== null ? displayToKm(parsed, settings.distanceUnit) : null;
  })();
  const nextDueDate =
    dateOrNull(input.nextDueDate) ??
    (lastServiceDate && intervalMonths
      ? addMonths(lastServiceDate, intervalMonths)
      : null);
  const nextDueOdometerKm =
    (() => {
      const parsed = numberOrNull(input.nextDueOdometer);
      return parsed !== null ? displayToKm(parsed, settings.distanceUnit) : null;
    })() ??
    (intervalKm && lastServiceOdometerKm !== null
      ? lastServiceOdometerKm + intervalKm
      : null);

  await prisma.maintenanceSchedule.update({
    where: { id: scheduleId },
    data: {
      vehicleId: input.vehicleId,
      name: input.name.trim(),
      serviceType: input.serviceType,
      intervalKm: intervalKm ?? null,
      intervalMonths: intervalMonths ?? null,
      lastServiceDate,
      lastServiceOdometerKm,
      nextDueDate,
      nextDueOdometerKm,
      notes: input.notes?.trim() || null,
      isActive: input.isActive === "on" || input.isActive === "true",
    },
  });
}

export async function setScheduleActive(
  scheduleId: string,
  isActive: boolean,
): Promise<void> {
  await prisma.maintenanceSchedule.update({
    where: { id: scheduleId },
    data: { isActive },
  });
}
