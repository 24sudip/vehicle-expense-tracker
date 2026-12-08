"use server";

import { revalidatePath } from "next/cache";
import { actionError, actionOk, flattenZodError, type ActionResult } from "@/lib/action-result";
import { formFile } from "@/lib/forms";
import {
  createMaintenanceEntry,
  createSchedule,
  setScheduleActive,
  updateMaintenanceEntry,
  updateSchedule,
} from "./service";
import { maintenanceFormSchema, scheduleFormSchema } from "./schemas";

function revalidateMaintenancePaths(vehicleId?: string) {
  revalidatePath("/");
  revalidatePath("/maintenance");
  revalidatePath("/expenses");
  revalidatePath("/reminders");
  revalidatePath("/reports");
  revalidatePath("/vehicles");
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
}

export async function createMaintenanceAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = maintenanceFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    const id = await createMaintenanceEntry(
      parsed.data,
      formFile(formData, "receipt"),
    );
    revalidateMaintenancePaths(parsed.data.vehicleId);
    return actionOk({ id }, "Maintenance saved.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not save the record.",
    );
  }
}

export async function updateMaintenanceAction(
  expenseId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = maintenanceFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await updateMaintenanceEntry(
      expenseId,
      parsed.data,
      formFile(formData, "receipt"),
      parsed.data.removeReceipt === "1",
    );
    revalidateMaintenancePaths(parsed.data.vehicleId);
    revalidatePath(`/expenses/${expenseId}`);
    return actionOk({ id: expenseId }, "Maintenance updated.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not update the record.",
    );
  }
}

export async function createScheduleAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = scheduleFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    const id = await createSchedule(parsed.data);
    revalidateMaintenancePaths(parsed.data.vehicleId);
    revalidatePath("/maintenance/schedules");
    return actionOk({ id }, "Schedule created.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not create the schedule.",
    );
  }
}

export async function updateScheduleAction(
  scheduleId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = scheduleFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await updateSchedule(scheduleId, parsed.data);
    revalidateMaintenancePaths(parsed.data.vehicleId);
    revalidatePath("/maintenance/schedules");
    return actionOk({ id: scheduleId }, "Schedule updated.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not update the schedule.",
    );
  }
}

export async function setScheduleActiveAction(
  scheduleId: string,
  isActive: boolean,
): Promise<ActionResult<{ id: string }>> {
  try {
    await setScheduleActive(scheduleId, isActive);
    revalidateMaintenancePaths();
    revalidatePath("/maintenance/schedules");
    return actionOk({ id: scheduleId }, isActive ? "Schedule resumed." : "Schedule paused.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not change the schedule.",
    );
  }
}
