import { z } from "zod";

export const PAYMENT_METHODS = [
  "CASH",
  "CARD",
  "BKASH",
  "NAGAD",
  "BANK_TRANSFER",
  "MOBILE_WALLET",
  "OTHER",
] as const;

export const quickExpenseSchema = z.object({
  occurredOn: z.string().min(1, "Choose a date"),
  vehicleId: z.string().min(1, "Choose a vehicle"),
  categoryId: z.string().min(1, "Choose a category"),
  amount: z.string().min(1, "Enter an amount"),
  description: z
    .string()
    .trim()
    .max(200, "Keep the description under 200 characters")
    .optional(),
});

export const expenseFormSchema = z.object({
  vehicleId: z.string().min(1, "Choose a vehicle"),
  categoryId: z.string().min(1, "Choose a category"),
  subcategoryId: z.string().optional(),
  occurredOn: z.string().min(1, "Choose a date"),
  amount: z.string().min(1, "Enter an amount"),
  description: z
    .string()
    .trim()
    .max(200, "Keep the description under 200 characters")
    .optional(),
  odometer: z.string().optional(),
  vendor: z
    .string()
    .trim()
    .max(120, "Keep the vendor under 120 characters")
    .optional(),
  paymentMethod: z.string().optional(),
  notes: z
    .string()
    .trim()
    .max(1000, "Keep notes under 1,000 characters")
    .optional(),
  tags: z
    .string()
    .trim()
    .max(200, "Keep tags under 200 characters")
    .optional(),
  isRecurring: z.string().optional(),
  removeReceipt: z.string().optional(),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
export type QuickExpenseValues = z.infer<typeof quickExpenseSchema>;
