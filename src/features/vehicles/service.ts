import "server-only";
import { prisma } from "@/lib/db";
import { parseDateOnly, todayDateOnly } from "@/lib/dates";
import { parseMoneyToMinor } from "@/lib/money";
import { displayToKm } from "@/lib/units";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { getSettings } from "@/lib/server/settings";
import { recalculateVehicleOdometer } from "@/lib/server/odometer";
import type {
  BodyStyle,
  FuelType,
  Transmission,
  VehicleCategory,
} from "@/generated/prisma/enums";
import {
  BODY_STYLES,
  FUEL_TYPES,
  TRANSMISSIONS,
  VEHICLE_CATEGORIES,
} from "./schemas";

export type VehicleFormInput = {
  name: string;
  manufacturer: string;
  model: string;
  variant?: string;
  category: string;
  bodyStyle?: string;
  modelYear?: string;
  registrationNumber?: string;
  registrationDate?: string;
  purchaseDate?: string;
  purchasePrice?: string;
  purchaseOdometer?: string;
  currentOdometer?: string;
  odometerDate?: string;
  odometerIsCorrection?: string;
  fuelType: string;
  engineCapacityCc?: string;
  batteryCapacityKwh?: string;
  transmission?: string;
  color?: string;
  vin?: string;
  engineNumber?: string;
  insuranceExpiryDate?: string;
  registrationExpiryDate?: string;
  notes?: string;
};

function parseIntOrNull(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isInteger(parsed) ? parsed : null;
}

function parseFloatOrNull(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function asEnum<T extends readonly string[]>(
  values: T,
  value: string,
  label: string,
): T[number] {
  if (!values.includes(value)) throw new Error(`Choose a valid ${label}.`);
  return value as T[number];
}

function optionalDate(value: string | undefined) {
  if (!value?.trim()) return null;
  const parsed = parseDateOnly(value);
  if (!parsed) throw new Error("One of the dates is invalid.");
  return parsed;
}

async function prepareVehicle(input: VehicleFormInput) {
  const settings = await getSettings();
  const category = asEnum(VEHICLE_CATEGORIES, input.category, "vehicle type") as VehicleCategory;
  const fuelType = asEnum(FUEL_TYPES, input.fuelType, "fuel type") as FuelType;
  const bodyStyle =
    category === "CAR" || category === "PICKUP" || category === "VAN"
      ? input.bodyStyle
        ? (asEnum(BODY_STYLES, input.bodyStyle, "body style") as BodyStyle)
        : null
      : null;
  const transmission = input.transmission
    ? (asEnum(TRANSMISSIONS, input.transmission, "transmission") as Transmission)
    : null;

  const modelYear = parseIntOrNull(input.modelYear);
  if (modelYear !== null && (modelYear < 1900 || modelYear > 2100)) {
    throw new Error("Enter a realistic model year.");
  }
  const engineCapacityCc = parseIntOrNull(input.engineCapacityCc);
  if (engineCapacityCc !== null && engineCapacityCc < 0) {
    throw new Error("Engine capacity cannot be negative.");
  }
  const batteryCapacityKwh = parseFloatOrNull(input.batteryCapacityKwh);
  if (batteryCapacityKwh !== null && batteryCapacityKwh < 0) {
    throw new Error("Battery capacity cannot be negative.");
  }

  let purchasePriceMinor: bigint | null = null;
  if (input.purchasePrice?.trim()) {
    purchasePriceMinor = parseMoneyToMinor(input.purchasePrice, settings.baseCurrency);
    if (purchasePriceMinor < 0n) throw new Error("Purchase price cannot be negative.");
  }

  const purchaseOdometerKm = parseFloatOrNull(input.purchaseOdometer);

  return {
    name: input.name.trim(),
    manufacturer: input.manufacturer.trim(),
    model: input.model.trim(),
    variant: input.variant?.trim() || null,
    category,
    bodyStyle,
    modelYear,
    registrationNumber: input.registrationNumber?.trim() || null,
    registrationDate: optionalDate(input.registrationDate),
    purchaseDate: optionalDate(input.purchaseDate),
    purchasePriceMinor,
    purchaseOdometerKm:
      purchaseOdometerKm !== null
        ? displayToKm(purchaseOdometerKm, settings.distanceUnit)
        : null,
    fuelType,
    engineCapacityCc,
    batteryCapacityKwh,
    transmission,
    color: input.color?.trim() || null,
    vin: input.vin?.trim() || null,
    engineNumber: input.engineNumber?.trim() || null,
    insuranceExpiryDate: optionalDate(input.insuranceExpiryDate),
    registrationExpiryDate: optionalDate(input.registrationExpiryDate),
    notes: input.notes?.trim() || null,
  };
}

async function ensureDefaultVehicle(vehicleId: string) {
  const settings = await prisma.appSettings.findUnique({ where: { id: 1 } });
  if (!settings?.defaultVehicleId) {
    await prisma.appSettings.upsert({
      where: { id: 1 },
      update: { defaultVehicleId: vehicleId },
      create: { id: 1, defaultVehicleId: vehicleId },
    });
  }
}

export async function createVehicle(
  input: VehicleFormInput,
  photo?: File | null,
): Promise<string> {
  const prepared = await prepareVehicle(input);
  const settings = await getSettings();
  const upload = photo ? await saveUpload(photo, "vehicle") : null;
  const odometerKm = input.currentOdometer
    ? displayToKm(Number(input.currentOdometer.replace(/,/g, "")), settings.distanceUnit)
    : 0;

  try {
    const id = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          ...prepared,
          currentOdometerKm: Number.isFinite(odometerKm) ? odometerKm : 0,
          photoPath: upload?.storageKey ?? null,
        },
        select: { id: true },
      });

      if (Number.isFinite(odometerKm) && odometerKm > 0) {
        await tx.odometerEntry.create({
          data: {
            vehicleId: vehicle.id,
            readingKm: odometerKm,
            recordedOn: optionalDate(input.odometerDate) ?? todayDateOnly(),
            kind: "MANUAL",
            note: "Initial odometer reading",
          },
        });
      }

      return vehicle.id;
    });

    await ensureDefaultVehicle(id);
    return id;
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function updateVehicle(
  vehicleId: string,
  input: VehicleFormInput,
  photo?: File | null,
  removePhoto?: boolean,
): Promise<string> {
  const existing = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { id: true, photoPath: true, currentOdometerKm: true },
  });
  if (!existing) throw new Error("Vehicle not found.");

  const prepared = await prepareVehicle(input);
  const settings = await getSettings();
  const upload = photo ? await saveUpload(photo, "vehicle") : null;
  const oldPhoto = existing.photoPath;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id: vehicleId },
        data: {
          ...prepared,
          ...(removePhoto
            ? { photoPath: null }
            : upload
              ? { photoPath: upload.storageKey }
              : {}),
        },
      });

      if (input.currentOdometer?.trim()) {
        const readingKm = displayToKm(
          Number(input.currentOdometer.replace(/,/g, "")),
          settings.distanceUnit,
        );
        if (!Number.isFinite(readingKm) || readingKm < 0) {
          throw new Error("Enter a valid odometer reading.");
        }
        const isCorrection = input.odometerIsCorrection === "on" || input.odometerIsCorrection === "true";
        if (Math.abs(readingKm - existing.currentOdometerKm) > 0.5) {
          if (readingKm < existing.currentOdometerKm && !isCorrection) {
            throw new Error(
              "The new reading is lower than the current one. Tick the correction box only if the odometer was reset or replaced.",
            );
          }
          await tx.odometerEntry.create({
            data: {
              vehicleId,
              readingKm,
              recordedOn: optionalDate(input.odometerDate) ?? todayDateOnly(),
              kind: isCorrection ? "CORRECTION" : "MANUAL",
              note: isCorrection ? "Odometer correction from vehicle form" : null,
            },
          });
        }
      }

      await recalculateVehicleOdometer(tx, vehicleId);
    });

    if ((removePhoto || upload) && oldPhoto && oldPhoto !== upload?.storageKey) {
      await deleteUpload(oldPhoto);
    }
    return vehicleId;
  } catch (error) {
    if (upload) await deleteUpload(upload.storageKey);
    throw error;
  }
}

export async function setVehicleArchived(
  vehicleId: string,
  archived: boolean,
): Promise<void> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) throw new Error("Vehicle not found.");

  await prisma.$transaction(async (tx) => {
    await tx.vehicle.update({
      where: { id: vehicleId },
      data: {
        isArchived: archived,
        archivedAt: archived ? new Date() : null,
      },
    });

    const settings = await tx.appSettings.findUnique({ where: { id: 1 } });
    if (settings?.defaultVehicleId === vehicleId) {
      const replacement = archived
        ? await tx.vehicle.findFirst({
            where: { isArchived: false, id: { not: vehicleId } },
            select: { id: true },
            orderBy: { createdAt: "asc" },
          })
        : null;
      await tx.appSettings.update({
        where: { id: 1 },
        data: { defaultVehicleId: replacement?.id ?? null },
      });
    }
  });
}

export async function addOdometerReading(
  vehicleId: string,
  input: { reading: string; recordedOn: string; kind: "MANUAL" | "CORRECTION"; note?: string },
): Promise<void> {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) throw new Error("Vehicle not found.");
  const settings = await getSettings();
  const raw = Number(input.reading.replace(/,/g, ""));
  if (!Number.isFinite(raw) || raw < 0) throw new Error("Enter a valid odometer reading.");
  const readingKm = displayToKm(raw, settings.distanceUnit);
  const recordedOn = parseDateOnly(input.recordedOn);
  if (!recordedOn) throw new Error("Choose a valid date.");

  if (input.kind === "MANUAL" && readingKm < vehicle.currentOdometerKm) {
    throw new Error(
      "This reading is lower than the current odometer. Record a correction if this is intentional.",
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.odometerEntry.create({
      data: {
        vehicleId,
        readingKm,
        recordedOn,
        kind: input.kind,
        previousKm: vehicle.currentOdometerKm,
        note: input.note?.trim() || null,
      },
    });
    await recalculateVehicleOdometer(tx, vehicleId);
  });
}
