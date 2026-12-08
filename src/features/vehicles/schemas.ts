import { z } from "zod";

export const VEHICLE_CATEGORIES = [
  "CAR",
  "MOTORCYCLE",
  "SCOOTER",
  "PICKUP",
  "VAN",
  "OTHER",
] as const;

export const BODY_STYLES = [
  "SEDAN",
  "HATCHBACK",
  "SUV",
  "CROSSOVER",
  "COUPE",
  "CONVERTIBLE",
  "WAGON",
  "MPV",
  "OTHER",
] as const;

export const FUEL_TYPES = [
  "PETROL",
  "OCTANE",
  "DIESEL",
  "CNG",
  "LPG",
  "ELECTRIC",
  "HYBRID",
  "OTHER",
] as const;

export const TRANSMISSIONS = [
  "MANUAL",
  "AUTOMATIC",
  "CVT",
  "DCT",
  "AMT",
  "OTHER",
] as const;

const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max} characters`).optional();

export const vehicleFormSchema = z.object({
  name: z.string().trim().min(1, "Give this vehicle a name").max(80),
  manufacturer: z.string().trim().min(1, "Enter the manufacturer").max(80),
  model: z.string().trim().min(1, "Enter the model").max(80),
  variant: optionalText(80),
  category: z.string().min(1, "Choose a vehicle type"),
  bodyStyle: z.string().optional(),
  modelYear: z.string().optional(),
  registrationNumber: optionalText(40),
  registrationDate: z.string().optional(),
  purchaseDate: z.string().optional(),
  purchasePrice: z.string().optional(),
  purchaseOdometer: z.string().optional(),
  currentOdometer: z.string().optional(),
  odometerDate: z.string().optional(),
  odometerIsCorrection: z.string().optional(),
  fuelType: z.string().min(1, "Choose a fuel type"),
  engineCapacityCc: z.string().optional(),
  batteryCapacityKwh: z.string().optional(),
  transmission: z.string().optional(),
  color: optionalText(40),
  vin: optionalText(40),
  engineNumber: optionalText(40),
  insuranceExpiryDate: z.string().optional(),
  registrationExpiryDate: z.string().optional(),
  notes: z.string().trim().max(1000).optional(),
  removePhoto: z.string().optional(),
});

export const odometerFormSchema = z.object({
  reading: z.string().min(1, "Enter the odometer reading"),
  recordedOn: z.string().min(1, "Choose a date"),
  kind: z.enum(["MANUAL", "CORRECTION"]).default("MANUAL"),
  note: z.string().trim().max(200).optional(),
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;
