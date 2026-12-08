import "server-only";
import { prisma } from "@/lib/db";
import { displayToKm } from "@/lib/units";
import { parseMoneyToMinor } from "@/lib/money";
import { parseDateOnly } from "@/lib/dates";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { getSettings } from "@/lib/server/settings";
import {
  assertOdometerReading,
  recalculateVehicleOdometer,
} from "@/lib/server/odometer";
import type { PaymentMethod } from "@/generated/prisma/enums";

export type ExpenseRecordInput = {
  vehicleId: string;
  categoryId: string;
  subcategoryId?: string;
  occurredOn: string;
  amount: string;
  description?: string;
  odometer?: string;
  vendor?: string;
  paymentMethod?: string;
  notes?: string;
  tags?: string;
  isRecurring?: boolean;
};

type PreparedExpense = {
  vehicleId: string;
  categoryId: string;
  subcategoryId: string | null;
  occurredOn: Date;
  amountMinor: bigint;
  currency: string;
  description: string | null;
  odometerKm: number | null;
  vendor: string | null;
  paymentMethod: PaymentMethod | null;
  notes: string | null;
  tags: string | null;
  isRecurring: boolean;
};

async function prepareExpense(
  input: ExpenseRecordInput,
): Promise<PreparedExpense> {
  const settings = await getSettings();

  if (!input.vehicleId) throw new Error("Choose a vehicle.");
  if (!input.categoryId) throw new Error("Choose a category.");
  const occurredOn = parseDateOnly(input.occurredOn);
  if (!occurredOn) throw new Error("Choose a valid expense date.");

  const amountMinor = parseMoneyToMinor(input.amount, settings.baseCurrency);
  if (amountMinor <= 0n) throw new Error("Amount must be greater than zero.");

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: input.vehicleId },
    select: { id: true, isArchived: true },
  });
  if (!vehicle) throw new Error("The selected vehicle no longer exists.");
  if (vehicle.isArchived) {
    throw new Error("Archived vehicles cannot receive new expenses.");
  }

  const category = await prisma.expenseCategory.findUnique({
    where: { id: input.categoryId },
    select: {
      id: true,
      isArchived: true,
      group: true,
      subcategories: { select: { id: true } },
    },
  });
  if (!category || category.isArchived) {
    throw new Error("Choose an active expense category.");
  }
  if (input.subcategoryId) {
    if (!category.subcategories.some((sub) => sub.id === input.subcategoryId)) {
      throw new Error("The selected subcategory does not belong to this category.");
    }
  }

  let odometerKm: number | null = null;
  if (input.odometer?.trim()) {
    const parsed = Number(input.odometer.replace(/,/g, ""));
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new Error("Enter a valid odometer reading.");
    }
    odometerKm = displayToKm(parsed, settings.distanceUnit);
  }

  const paymentMethod =
    input.paymentMethod &&
    [
      "CASH",
      "CARD",
      "BKASH",
      "NAGAD",
      "BANK_TRANSFER",
      "MOBILE_WALLET",
      "OTHER",
    ].includes(input.paymentMethod)
      ? (input.paymentMethod as PaymentMethod)
      : null;

  return {
    vehicleId: input.vehicleId,
    categoryId: input.categoryId,
    subcategoryId: input.subcategoryId || null,
    occurredOn,
    amountMinor,
    currency: settings.baseCurrency,
    description: input.description?.trim() || null,
    odometerKm,
    vendor: input.vendor?.trim() || null,
    paymentMethod,
    notes: input.notes?.trim() || null,
    tags: input.tags?.trim() || null,
    isRecurring: Boolean(input.isRecurring),
  };
}

export async function createExpense(
  input: ExpenseRecordInput,
  receiptFile?: File | null,
): Promise<string> {
  const prepared = await prepareExpense(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;

  try {
    const id = await prisma.$transaction(async (tx) => {
      if (prepared.odometerKm !== null) {
        await assertOdometerReading(
          tx,
          prepared.vehicleId,
          prepared.odometerKm,
          prepared.occurredOn,
        );
      }

      const expense = await tx.expense.create({
        data: {
          ...prepared,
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

      if (
        prepared.odometerKm !== null &&
        prepared.odometerKm > 0
      ) {
        const vehicle = await tx.vehicle.findUniqueOrThrow({
          where: { id: prepared.vehicleId },
          select: { currentOdometerKm: true },
        });
        if (prepared.odometerKm > vehicle.currentOdometerKm) {
          await tx.vehicle.update({
            where: { id: prepared.vehicleId },
            data: { currentOdometerKm: prepared.odometerKm },
          });
        }
      }

      return expense.id;
    });

    return id;
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function updateExpense(
  expenseId: string,
  input: ExpenseRecordInput,
  receiptFile?: File | null,
  removeReceipt?: boolean,
): Promise<string> {
  const existing = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: {
      id: true,
      vehicleId: true,
      attachments: { select: { id: true, storageKey: true } },
    },
  });
  if (!existing) throw new Error("Expense not found.");

  const prepared = await prepareExpense(input);
  const upload = receiptFile ? await saveUpload(receiptFile, "receipt") : null;
  const attachmentsToDelete: string[] = [];

  try {
    const result = await prisma.$transaction(async (tx) => {
      if (prepared.odometerKm !== null) {
        await assertOdometerReading(
          tx,
          prepared.vehicleId,
          prepared.odometerKm,
          prepared.occurredOn,
          { ignoreExpenseId: expenseId },
        );
      }

      if (removeReceipt) {
        await tx.attachment.deleteMany({ where: { expenseId } });
        attachmentsToDelete.push(...existing.attachments.map((a) => a.storageKey));
      }

      if (upload) {
        await tx.attachment.deleteMany({ where: { expenseId } });
        attachmentsToDelete.push(...existing.attachments.map((a) => a.storageKey));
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
        data: prepared,
      });

      return prepared.vehicleId;
    });

    await Promise.all(attachmentsToDelete.map((key) => deleteUpload(key)));
    await prisma.$transaction(async (tx) => {
      await recalculateVehicleOdometer(tx, result);
      if (existing.vehicleId !== result) {
        await recalculateVehicleOdometer(tx, existing.vehicleId);
      }
    });
    return expenseId;
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    select: {
      id: true,
      vehicleId: true,
      attachments: { select: { storageKey: true } },
    },
  });
  if (!expense) throw new Error("Expense not found.");

  await prisma.$transaction(async (tx) => {
    await tx.expense.delete({ where: { id: expenseId } });
    await recalculateVehicleOdometer(tx, expense.vehicleId);
  });

  await Promise.all(
    expense.attachments.map((attachment) => deleteUpload(attachment.storageKey)),
  );
}

export async function createQuickExpense(
  input: ExpenseRecordInput,
): Promise<string> {
  const category = await prisma.expenseCategory.findUnique({
    where: { id: input.categoryId },
    select: { group: true },
  });
  if (!category) throw new Error("Choose a valid category.");
  if (category.group === "FUEL" || category.group === "MAINTENANCE") {
    throw new Error(
      "Use the Fuel or Maintenance form for these categories so the details stay linked.",
    );
  }
  if (!input.description?.trim()) {
    throw new Error("Add a short description for this expense.");
  }
  return createExpense(input);
}
