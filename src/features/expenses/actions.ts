"use server";

import { revalidatePath } from "next/cache";
import { actionError, actionOk, flattenZodError, type ActionResult } from "@/lib/action-result";
import { formFile } from "@/lib/forms";
import {
  createExpense,
  createQuickExpense,
  deleteExpense,
  updateExpense,
} from "./service";
import { expenseFormSchema, quickExpenseSchema } from "./schemas";

function toInput(data: ReturnType<typeof expenseFormSchema.parse>) {
  return {
    vehicleId: data.vehicleId,
    categoryId: data.categoryId,
    subcategoryId: data.subcategoryId,
    occurredOn: data.occurredOn,
    amount: data.amount,
    description: data.description,
    odometer: data.odometer,
    vendor: data.vendor,
    paymentMethod: data.paymentMethod,
    notes: data.notes,
    tags: data.tags,
    isRecurring: data.isRecurring === "on" || data.isRecurring === "true",
  };
}

function revalidateExpensePaths(vehicleId?: string) {
  revalidatePath("/");
  revalidatePath("/expenses");
  revalidatePath("/reports");
  revalidatePath("/fuel");
  revalidatePath("/maintenance");
  revalidatePath("/reminders");
  revalidatePath("/vehicles");
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
}

export async function createExpenseAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }

  try {
    const id = await createExpense(
      toInput(parsed.data),
      formFile(formData, "receipt"),
    );
    revalidateExpensePaths(parsed.data.vehicleId);
    return actionOk({ id }, "Expense saved.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not save the expense.",
    );
  }
}

export async function updateExpenseAction(
  expenseId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }

  try {
    await updateExpense(
      expenseId,
      toInput(parsed.data),
      formFile(formData, "receipt"),
      parsed.data.removeReceipt === "1",
    );
    revalidateExpensePaths(parsed.data.vehicleId);
    revalidatePath(`/expenses/${expenseId}`);
    return actionOk({ id: expenseId }, "Expense updated.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not update the expense.",
    );
  }
}

export async function createQuickExpenseAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = quickExpenseSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }

  try {
    const id = await createQuickExpense({
      ...parsed.data,
      isRecurring: false,
    });
    revalidateExpensePaths(parsed.data.vehicleId);
    return actionOk({ id }, "Expense added.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not add the expense.",
    );
  }
}

export async function deleteExpenseAction(
  expenseId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    await deleteExpense(expenseId);
    revalidateExpensePaths();
    return actionOk({ id: expenseId }, "Expense deleted.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not delete the expense.",
    );
  }
}
