"use server";

import { revalidatePath } from "next/cache";
import { actionError, actionOk, flattenZodError, type ActionResult } from "@/lib/action-result";
import { formFile } from "@/lib/forms";
import { settingsSchema, restoreSchema } from "./schemas";
import { updateSettings, clearDemoData } from "./service";
import { createBackup, restoreBackup, type BackupSummary, type RestoreResult } from "./backup";

function revalidateAll() {
  revalidatePath("/", "layout");
}

export async function updateSettingsAction(
  formData: FormData,
): Promise<ActionResult<{ ok: true }>> {
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return actionError("Check the highlighted fields.", {
      fieldErrors: flattenZodError(parsed.error.issues),
    });
  }
  try {
    await updateSettings(parsed.data);
    revalidateAll();
    return actionOk({ ok: true }, "Settings saved.");
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not save settings.",
    );
  }
}

export async function createBackupAction(): Promise<ActionResult<BackupSummary>> {
  try {
    const summary = await createBackup();
    revalidatePath("/settings");
    return actionOk(summary, `Backup created: ${summary.filename}`);
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not create the backup.",
    );
  }
}

export async function restoreBackupAction(
  formData: FormData,
): Promise<ActionResult<RestoreResult>> {
  const parsed = restoreSchema.safeParse({
    confirmation: formData.get("confirmation"),
  });
  if (!parsed.success) {
    return actionError("Type RESTORE to confirm.");
  }
  if (parsed.data.confirmation !== "RESTORE") {
    return actionError('Type RESTORE exactly to confirm the restore.');
  }

  const file = formFile(formData, "backup");
  if (!file) {
    return actionError("Choose a backup ZIP file.");
  }

  try {
    const result = await restoreBackup(file);
    revalidateAll();
    return actionOk(
      result,
      "Backup restored. A safety backup of the previous data was saved.",
    );
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not restore the backup.",
    );
  }
}

export async function clearDemoDataAction(): Promise<
  ActionResult<{ vehicles: number; expenses: number }>
> {
  try {
    const result = await clearDemoData();
    revalidateAll();
    return actionOk(
      result,
      `Demo data cleared: ${result.vehicles} vehicles and ${result.expenses} expenses removed.`,
    );
  } catch (error) {
    return actionError(
      error instanceof Error ? error.message : "Could not clear the demo data.",
    );
  }
}
