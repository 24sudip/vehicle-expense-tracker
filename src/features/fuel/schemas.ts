import { z } from "zod";

export const FUEL_UNITS = ["LITRE", "KWH", "GALLON", "KG", "CUBIC_METRE"] as const;
export const FILL_TYPES = ["FULL", "PARTIAL", "UNKNOWN"] as const;

export const fuelFormSchema = z.object({
  vehicleId: z.string().min(1, "Choose a vehicle"),
  occurredOn: z.string().min(1, "Choose a date"),
  amount: z.string().min(1, "Enter the total cost"),
  quantity: z.string().min(1, "Enter the quantity"),
  unit: z.enum(FUEL_UNITS),
  unitPrice: z.string().optional(),
  fillType: z.enum(FILL_TYPES),
  fuelType: z.string().min(1, "Choose a fuel type"),
  odometer: z.string().min(1, "Enter the odometer reading"),
  vendor: z.string().trim().max(120).optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().trim().max(1000).optional(),
  subcategoryId: z.string().optional(),
  removeReceipt: z.string().optional(),
});

export type FuelFormValues = z.infer<typeof fuelFormSchema>;
