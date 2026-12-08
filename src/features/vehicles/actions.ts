"use server";

import { revalidatePath } from "next/cache";
import { actionError, actionOk, flattenZodError, type ActionResult } from "@/lib/action-result";
import { formFile } from "@/lib/forms";
import {
  addOdometerReading,
  createVehicle,
  setVehicleArchived,
  updateVehicle,
  type VehicleFormInput,
} from "./service";
import { odometerFormSchema, vehicleFormSchema } from "./schemas";

function revalidateVehiclePaths(vehicleId?: string) {
  revalidatePath("/");
  revalidatePath("/vehicles");
  revalidatePath("/expenses");
  revalidatePath("/fuel");
  revalidatePath("/maintenance");
  revalidatePath("/reminders");
  revalidatePath("/reports");
  if (vehicleId) revalidatePath(`/vehicles/${vehicleId}`);
}

function toInput(data: ReturnType<typeof vehicleFormSchema.parse>): VehicleFormInput {
  return data;
}

export async function createVehicleAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = vehicleFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    const id = await createVehicle(toInput(parsed.data), formFile(formData, "photo"));
    revalidateVehiclePaths(id);
    return actionOk({ id }, "Vehicle added.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not add the vehicle.",
    );
  }
}

export async function updateVehicleAction(
  vehicleId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = vehicleFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await updateVehicle(
      vehicleId,
      toInput(parsed.data),
      formFile(formData, "photo"),
      parsed.data.removePhoto === "1",
    );
    revalidateVehiclePaths(vehicleId);
    return actionOk({ id: vehicleId }, "Vehicle updated.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not update the vehicle.",
    );
  }
}

export async function setVehicleArchivedAction(
  vehicleId: string,
  archived: boolean,
): Promise<ActionResult<{ id: string }>> {
  try {
    await setVehicleArchived(vehicleId, archived);
    revalidateVehiclePaths(vehicleId);
    return actionOk(
      { id: vehicleId },
      archived ? "Vehicle archived." : "Vehicle restored.",
    );
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not change the vehicle.",
    );
  }
}

export async function addOdometerAction(
  vehicleId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = odometerFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await addOdometerReading(vehicleId, parsed.data);
    revalidateVehiclePaths(vehicleId);
    return actionOk({ id: vehicleId }, "Odometer reading recorded.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not record the reading.",
    );
  }
}
