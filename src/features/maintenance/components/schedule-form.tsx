"use client";

import { useState, useTransition } from "react";
import type { BaseSyntheticEvent } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ErrorBanner,
  Field,
  FormActions,
  FormSection,
  NativeSelect,
} from "@/components/forms/field";
import { MAINTENANCE_TYPE_LABELS } from "@/lib/constants";
import {
  createScheduleAction,
  updateScheduleAction,
} from "@/features/maintenance/actions";
import {
  scheduleFormSchema,
  type ScheduleFormValues,
} from "@/features/maintenance/schemas";

export function ScheduleForm({
  mode,
  scheduleId,
  vehicles,
  distanceUnit,
  defaults,
}: {
  mode: "create" | "edit";
  scheduleId?: string;
  vehicles: Array<{ id: string; name: string }>;
  distanceUnit: "KM" | "MI";
  defaults?: Partial<ScheduleFormValues>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState((defaults?.isActive ?? "on") !== "");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleFormSchema),
    defaultValues: {
      vehicleId: vehicles[0]?.id ?? "",
      name: "",
      serviceType: "ROUTINE_SERVICE",
      intervalKm: "",
      intervalMonths: "",
      lastServiceDate: "",
      lastServiceOdometer: "",
      nextDueDate: "",
      nextDueOdometer: "",
      notes: "",
      isActive: "on",
      ...defaults,
    },
  });

  function onSubmit(values: ScheduleFormValues, event?: BaseSyntheticEvent) {
    setServerError(null);
    const formElement = event?.currentTarget as HTMLFormElement | undefined;
    if (!formElement) return;
    const formData = new FormData(formElement);
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createScheduleAction(formData)
          : await updateScheduleAction(scheduleId as string, formData);

      if (!result.ok) {
        setServerError(result.error);
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (key in values) {
            setError(key as keyof ScheduleFormValues, {
              type: "server",
              message: messages[0],
            });
          }
        }
        return;
      }
      toast.success(mode === "create" ? "Schedule created" : "Schedule updated");
      router.push("/maintenance/schedules");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <ErrorBanner message={serverError} />

      <FormSection
        title="Schedule"
        description="Use a distance interval, a time interval, or both. The earlier trigger wins."
      >
        <Field label="Vehicle" htmlFor="vehicleId" error={errors.vehicleId?.message} required>
          <NativeSelect id="vehicleId" {...register("vehicleId")}>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Name" htmlFor="name" error={errors.name?.message} required>
          <Input id="name" placeholder="e.g. Engine oil & filter" className="bg-white" {...register("name")} />
        </Field>
        <Field label="Service type" htmlFor="serviceType" error={errors.serviceType?.message} required>
          <NativeSelect id="serviceType" {...register("serviceType")}>
            {Object.entries(MAINTENANCE_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Active" htmlFor="isActive">
          <label className="flex h-9 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-xs text-slate-soft">
            <input type="hidden" name="isActive" value={isActive ? "on" : ""} readOnly />
            <input
              id="isActive"
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            Include this schedule in reminders
          </label>
        </Field>
        <Field
          label={`Distance interval (${distanceUnit === "MI" ? "mi" : "km"})`}
          htmlFor="intervalKm"
          hint="e.g. every 5,000 km for an oil change."
        >
          <Input id="intervalKm" inputMode="numeric" placeholder="5000" className="bg-white" {...register("intervalKm")} />
        </Field>
        <Field label="Time interval (months)" htmlFor="intervalMonths" hint="e.g. every 6 months.">
          <Input id="intervalMonths" inputMode="numeric" placeholder="6" className="bg-white" {...register("intervalMonths")} />
        </Field>
      </FormSection>

      <FormSection
        title="Service history"
        description="Optional. The app can derive the next due from the last service."
      >
        <Field label="Last service date" htmlFor="lastServiceDate">
          <Input id="lastServiceDate" type="date" className="bg-white" {...register("lastServiceDate")} />
        </Field>
        <Field label="Last service odometer" htmlFor="lastServiceOdometer">
          <Input id="lastServiceOdometer" inputMode="decimal" placeholder="40,000" className="bg-white" {...register("lastServiceOdometer")} />
        </Field>
        <Field label="Next due date" htmlFor="nextDueDate" hint="Leave blank to calculate from the last service.">
          <Input id="nextDueDate" type="date" className="bg-white" {...register("nextDueDate")} />
        </Field>
        <Field label="Next due odometer" htmlFor="nextDueOdometer" hint="Leave blank to calculate from the last service.">
          <Input id="nextDueOdometer" inputMode="decimal" placeholder="45,000" className="bg-white" {...register("nextDueOdometer")} />
        </Field>
        <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
          <Textarea id="notes" rows={2} placeholder="Anything worth remembering." className="bg-white" {...register("notes")} />
        </Field>
      </FormSection>

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="max-w-md text-[11px] text-slate-soft">
          Reminders are derived from this schedule. Nothing is pushed externally; they
          appear inside the app and on the dashboard.
        </p>
        <FormActions
          pending={pending}
          submitLabel={mode === "create" ? "Create schedule" : "Save schedule"}
          cancelHref="/maintenance/schedules"
        />
      </div>
    </form>
  );
}
