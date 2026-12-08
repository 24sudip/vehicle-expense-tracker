"use server";

import { revalidatePath } from "next/cache";
import { actionError, actionOk, flattenZodError, type ActionResult } from "@/lib/action-result";
import { formFile } from "@/lib/forms";
import { createFuelEntry, updateFuelEntry } from "./service";
import { fuelFormSchema } from "./schemas";

function revalidateFuelPaths(vehicleId?: string) {
  revalidatePath("/");
  revalidatePath("/fuel");
  revalidatePath("/expenses");
  revalidatePath("/reports");
  revalidatePath("/vehicles");
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
}

export async function createFuelEntryAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = fuelFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    const id = await createFuelEntry(parsed.data, formFile(formData, "receipt"));
    revalidateFuelPaths(parsed.data.vehicleId);
    return actionOk({ id }, "Fuel entry saved.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not save the fuel entry.",
    );
  }
}

export async function updateFuelEntryAction(
  expenseId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = fuelFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await updateFuelEntry(
      expenseId,
      parsed.data,
      formFile(formData, "receipt"),
      parsed.data.removeReceipt === "1",
    );
    revalidateFuelPaths(parsed.data.vehicleId);
    revalidatePath(`/fuel/${expenseId}`);
    return actionOk({ id: expenseId }, "Fuel entry updated.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not update the fuel entry.",
    );
  }
}
