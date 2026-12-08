import "server-only";
import { prisma } from "@/lib/db";
import type { FuelType, PaymentMethod } from "@/generated/prisma/enums";
import { parseDateOnly } from "@/lib/dates";
import { parseMoneyToMinor } from "@/lib/money";
import { displayToKm } from "@/lib/units";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { getSettings } from "@/lib/server/settings";
import {
  assertOdometerReading,
  recalculateVehicleOdometer,
} from "@/lib/server/odometer";
import type { FuelFormValues } from "./schemas";

export type FuelInput = FuelFormValues;

function toEnum(value: string | undefined) {
  const paymentMethods = [
    "CASH",
    "CARD",
    "BKASH",
    "NAGAD",
    "BANK_TRANSFER",
    "MOBILE_WALLET",
    "OTHER",
  ];
  return value && paymentMethods.includes(value)
    ? (value as PaymentMethod)
    : null;
}

async function prepareFuel(input: FuelInput) {
  const settings = await getSettings();
  const occurredOn = parseDateOnly(input.occurredOn);
  if (!occurredOn) throw new Error("Choose a valid fuel date.");

  const amountMinor = parseMoneyToMinor(input.amount, settings.baseCurrency);
  if (amountMinor <= 0n) throw new Error("Total cost must be greater than zero.");

  const quantity = Number(input.quantity.replace(/,/g, ""));
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Enter a valid quantity.");
  }

  const rawOdometer = Number(input.odometer.replace(/,/g, ""));
  if (!Number.isFinite(rawOdometer) || rawOdometer < 0) {
    throw new Error("Enter a valid odometer reading.");
  }
  const odometerKm = displayToKm(rawOdometer, settings.distanceUnit);

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
    select: { id: true, isArchived: true, fuelType: true },
  });
  if (!vehicle) throw new Error("The selected vehicle no longer exists.");
  if (vehicle.isArchived) {
    throw new Error("Archived vehicles cannot receive new fuel entries.");
  }

  const category = await prisma.expenseCategory.findUnique({
    where: { slug: "fuel" },
    select: { id: true, isArchived: true },
  });
  if (!category || category.isArchived) {
    throw new Error("The Fuel category is missing. Restore it in Settings.");
  }

  let subcategoryId: string | null = null;
  if (input.subcategoryId?.trim()) {
    const sub = await prisma.expenseSubcategory.findFirst({
      where: { id: input.subcategoryId, categoryId: category.id },
      select: { id: true },
    });
    subcategoryId = sub?.id ?? null;
  }

  let unitPriceMinor: bigint | null = null;
  if (input.unitPrice?.trim()) {
    unitPriceMinor = parseMoneyToMinor(input.unitPrice, settings.baseCurrency);
    if (unitPriceMinor < 0n) throw new Error("Unit price cannot be negative.");
  } else {
    unitPriceMinor = BigInt(Math.round(Number(amountMinor) / quantity));
  }

  const fuelType = (
    ["PETROL", "OCTANE", "DIESEL", "CNG", "LPG", "ELECTRIC", "HYBRID", "OTHER"].includes(
      input.fuelType,
    )
      ? input.fuelType
      : vehicle.fuelType
  ) as FuelType;

  return {
    vehicleId: input.vehicleId,
    categoryId: category.id,
    subcategoryId,
    occurredOn,
    amountMinor,
    currency: settings.baseCurrency,
    odometerKm,
    vendor: input.vendor?.trim() || null,
    paymentMethod: toEnum(input.paymentMethod),
    notes: input.notes?.trim() || null,
    description: `Fuel · ${input.fillType === "FULL" ? "Full tank" : input.fillType === "PARTIAL" ? "Partial fill" : "Fill"}`,
    fuel: {
      fuelType,
      quantity,
      unit: input.unit,
      unitPriceMinor,
      fillType: input.fillType,
    },
  };
}

export async function createFuelEntry(
  input: FuelInput,
  receiptFile?: File | null,
): Promise<string> {
  const prepared = await prepareFuel(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;

  try {
    const id = await prisma.$transaction(async (tx) => {
      await assertOdometerReading(
        tx,
        prepared.vehicleId,
        prepared.odometerKm as number,
        prepared.occurredOn,
      );

      const expense = await tx.expense.create({
        data: {
          vehicleId: prepared.vehicleId,
          categoryId: prepared.categoryId,
          subcategoryId: prepared.subcategoryId,
          occurredOn: prepared.occurredOn,
          amountMinor: prepared.amountMinor,
          currency: prepared.currency,
          odometerKm: prepared.odometerKm,
          vendor: prepared.vendor,
          paymentMethod: prepared.paymentMethod,
          notes: prepared.notes,
          description: prepared.description,
          fuelRecord: { create: prepared.fuel },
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
        select: { id: true },
      });

      await recalculateVehicleOdometer(tx, prepared.vehicleId);
      return expense.id;
    });

    return id;
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function updateFuelEntry(
  expenseId: string,
  input: FuelInput,
  receiptFile?: File | null,
  removeReceipt?: boolean,
): Promise<void> {
  const existing = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: {
      id: true,
      vehicleId: true,
      fuelRecord: { select: { id: true } },
      attachments: { select: { storageKey: true } },
    },
  });
  if (!existing) throw new Error("Fuel entry not found.");
  if (!existing.fuelRecord) {
    throw new Error("This expense is not a fuel record.");
  }

  const prepared = await prepareFuel(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;
  const toDelete: string[] = [];

  try {
    await prisma.$transaction(async (tx) => {
      await assertOdometerReading(
        tx,
        prepared.vehicleId,
        prepared.odometerKm as number,
        prepared.occurredOn,
        { ignoreExpenseId: expenseId },
      );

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
        data: {
          vehicleId: prepared.vehicleId,
          categoryId: prepared.categoryId,
          subcategoryId: prepared.subcategoryId,
          occurredOn: prepared.occurredOn,
          amountMinor: prepared.amountMinor,
          currency: prepared.currency,
          odometerKm: prepared.odometerKm,
          vendor: prepared.vendor,
          paymentMethod: prepared.paymentMethod,
          notes: prepared.notes,
          description: prepared.description,
        },
      });

      await tx.fuelRecord.update({
        where: { expenseId },
        data: prepared.fuel,
      });

      await recalculateVehicleOdometer(tx, prepared.vehicleId);
      if (existing.vehicleId !== prepared.vehicleId) {
        await recalculateVehicleOdometer(tx, existing.vehicleId);
      }
    });

    await Promise.all(toDelete.map((key) => deleteUpload(key)));
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function getFuelSubcategoryOptions() {
  const category = await prisma.expenseCategory.findUnique({
    where: { slug: "fuel" },
    select: {
      id: true,
      subcategories: {
        where: { isArchived: false },
        select: { id: true, name: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
  return { categoryId: category?.id ?? null, subcategories: category?.subcategories ?? [] };
}

export function fuelCostPerUnitMinor(
  amountMinor: bigint,
  quantity: number,
): bigint {
  if (quantity <= 0) return 0n;
  return BigInt(Math.round(Number(amountMinor) / quantity));
}
