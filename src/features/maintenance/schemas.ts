import { z } from "zod";

export const MAINTENANCE_TYPES = [
  "ROUTINE_SERVICE",
  "OIL_CHANGE",
  "TIRE_ROTATION",
  "TIRE_REPLACEMENT",
  "BATTERY_REPLACEMENT",
  "BRAKE_SERVICE",
  "ENGINE_REPAIR",
  "TRANSMISSION_REPAIR",
  "INSPECTION",
  "OTHER",
] as const;

export const maintenanceFormSchema = z.object({
  vehicleId: z.string().min(1, "Choose a vehicle"),
  occurredOn: z.string().min(1, "Choose a date"),
  amount: z.string().min(1, "Enter the cost"),
  serviceType: z.enum(MAINTENANCE_TYPES),
  odometer: z.string().optional(),
  technician: z.string().trim().max(120).optional(),
  vendor: z.string().trim().max(120).optional(),
  partsReplaced: z.string().trim().max(500).optional(),
  description: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(1000).optional(),
  paymentMethod: z.string().optional(),
  warrantyUntil: z.string().optional(),
  warrantyNotes: z.string().trim().max(300).optional(),
  nextServiceDate: z.string().optional(),
  nextServiceOdometer: z.string().optional(),
  scheduleId: z.string().optional(),
  componentId: z.string().optional(),
  componentBrand: z.string().trim().max(80).optional(),
  componentModel: z.string().trim().max(80).optional(),
  componentWarrantyMonths: z.string().optional(),
  removeReceipt: z.string().optional(),
});

export const scheduleFormSchema = z.object({
  vehicleId: z.string().min(1, "Choose a vehicle"),
  name: z.string().trim().min(1, "Name the schedule").max(100),
  serviceType: z.enum(MAINTENANCE_TYPES),
  intervalKm: z.string().optional(),
  intervalMonths: z.string().optional(),
  lastServiceDate: z.string().optional(),
  lastServiceOdometer: z.string().optional(),
  nextDueDate: z.string().optional(),
  nextDueOdometer: z.string().optional(),
  notes: z.string().trim().max(500).optional(),
  isActive: z.string().optional(),
});

export type MaintenanceFormValues = z.infer<typeof maintenanceFormSchema>;
export type ScheduleFormValues = z.infer<typeof scheduleFormSchema>;
