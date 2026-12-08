import { z } from "zod";

export const DATE_FORMATS = [
  "dd MMM yyyy",
  "dd/MM/yyyy",
  "yyyy-MM-dd",
  "MMM d, yyyy",
] as const;

export const settingsSchema = z.object({
  ownerName: z.string().trim().max(80).optional(),
  baseCurrency: z.enum(["BDT", "USD", "EUR", "GBP", "INR"]),
  dateFormat: z.enum(DATE_FORMATS),
  distanceUnit: z.enum(["KM", "MI"]),
  fuelEconomyUnit: z.enum(["KM_PER_LITRE", "LITRES_PER_100KM"]),
  defaultDashboardRange: z.enum([
    "THIS_MONTH",
    "LAST_MONTH",
    "LAST_3_MONTHS",
    "LAST_6_MONTHS",
    "THIS_YEAR",
    "LAST_YEAR",
    "ALL_TIME",
  ]),
  reminderLeadDays: z.coerce.number().int().min(1).max(120),
  reminderLeadKm: z.coerce.number().int().min(50).max(10000),
  defaultVehicleId: z.string().optional(),
});

export type SettingsValues = z.infer<typeof settingsSchema>;

export const restoreSchema = z.object({
  confirmation: z.string().trim(),
});
