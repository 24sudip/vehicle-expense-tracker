"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Paperclip, Trash2, Wrench } from "lucide-react";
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
import {
  MAINTENANCE_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import {
  createMaintenanceAction,
  updateMaintenanceAction,
} from "@/features/maintenance/actions";
import {
  maintenanceFormSchema,
  type MaintenanceFormValues,
} from "@/features/maintenance/schemas";

type VehicleChoice = {
  id: string;
  name: string;
  currentOdometerKm: number;
  fuelType: string;
};

type ScheduleChoice = {
  id: string;
  vehicleId: string;
  name: string;
};

type ComponentChoice = { id: string; name: string };

export function MaintenanceForm({
  mode,
  expenseId,
  vehicles,
  schedules,
  components,
  currency,
  distanceUnit,
  defaults,
  attachments = [],
}: {
  mode: "create" | "edit";
  expenseId?: string;
  vehicles: VehicleChoice[];
  schedules: ScheduleChoice[];
  components: ComponentChoice[];
  currency: string;
  distanceUnit: "KM" | "MI";
  defaults?: Partial<MaintenanceFormValues>;
  attachments?: Array<{ id: string; url: string; originalName: string }>;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<MaintenanceFormValues>({
    resolver: zodResolver(maintenanceFormSchema),
    defaultValues: {
      vehicleId: vehicles[0]?.id ?? "",
      occurredOn: defaults?.occurredOn ?? "",
      amount: "",
      serviceType: "ROUTINE_SERVICE",
      odometer: "",
      technician: "",
      vendor: "",
      partsReplaced: "",
      description: "",
      notes: "",
      paymentMethod: "",
      warrantyUntil: "",
      warrantyNotes: "",
      nextServiceDate: "",
      nextServiceOdometer: "",
      scheduleId: "",
      componentId: "",
      componentBrand: "",
      componentModel: "",
      componentWarrantyMonths: "",
      removeReceipt: "",
      ...defaults,
    },
  });

  const vehicleId = watch("vehicleId");
  const componentId = watch("componentId");
  const scheduleId = watch("scheduleId");

  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId),
    [vehicles, vehicleId],
  );
  const vehicleSchedules = useMemo(
    () => schedules.filter((schedule) => schedule.vehicleId === vehicleId),
    [schedules, vehicleId],
  );
  const selectedSchedule = vehicleSchedules.find((schedule) => schedule.id === scheduleId);

  function onSubmit(values: MaintenanceFormValues) {
    setServerError(null);
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    if (removeReceipt) formData.set("removeReceipt", "1");
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createMaintenanceAction(formData)
          : await updateMaintenanceAction(expenseId as string, formData);

      if (!result.ok) {
        setServerError(result.error);
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (key in values) {
            setError(key as keyof MaintenanceFormValues, {
              type: "server",
              message: messages[0],
            });
          }
        }
        return;
      }
      toast.success(mode === "create" ? "Maintenance saved" : "Maintenance updated");
      router.push(mode === "create" ? "/maintenance" : `/expenses/${expenseId}`);
      router.refresh();
    });
  }

  if (vehicles.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-mint-50/60 p-8 text-center">
        <p className="text-sm font-semibold text-ink">Add a vehicle first</p>
        <p className="mt-1 text-xs text-slate-soft">Maintenance records need a vehicle.</p>
        <Link
          href="/vehicles/new"
          className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-deep"
        >
          Add vehicle
        </Link>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <ErrorBanner message={serverError} />

      <FormSection
        title="Service"
        description="Link a schedule to keep its reminder up to date automatically."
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
        <Field label="Date" htmlFor="occurredOn" error={errors.occurredOn?.message} required>
          <Input id="occurredOn" type="date" className="bg-white" {...register("occurredOn")} />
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
        <Field label={`Cost (${currency})`} htmlFor="amount" error={errors.amount?.message} required>
          <Input id="amount" inputMode="decimal" placeholder="6,500" className="bg-white" {...register("amount")} />
        </Field>
        <Field
          label={`Odometer (${distanceUnit === "MI" ? "mi" : "km"})`}
          htmlFor="odometer"
          hint={
            selectedVehicle
              ? `Latest known: ${Math.round(selectedVehicle.currentOdometerKm).toLocaleString("en-US")} km`
              : "Required when linking a component replacement."
          }
        >
          <Input id="odometer" inputMode="decimal" placeholder="43,100" className="bg-white" {...register("odometer")} />
        </Field>
        {vehicleSchedules.length > 0 ? (
          <Field
            label="Schedule"
            htmlFor="scheduleId"
            hint={
              selectedSchedule
                ? "The schedule's last service and next due will be updated on save."
                : "Optional. Link this service to a recurring schedule."
            }
          >
            <NativeSelect id="scheduleId" {...register("scheduleId")}>
              <option value="">Not linked</option>
              {vehicleSchedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {schedule.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
        <Field label="Description" htmlFor="description" className="sm:col-span-2">
          <Input
            id="description"
            placeholder="e.g. 40,000 km full service with engine oil change"
            className="bg-white"
            {...register("description")}
          />
        </Field>
        <Field label="Workshop" htmlFor="vendor">
          <Input id="vendor" placeholder="e.g. Navana Servicing" className="bg-white" {...register("vendor")} />
        </Field>
        <Field label="Technician" htmlFor="technician">
          <Input id="technician" placeholder="Optional" className="bg-white" {...register("technician")} />
        </Field>
        <Field label="Payment method" htmlFor="paymentMethod">
          <NativeSelect id="paymentMethod" {...register("paymentMethod")}>
            <option value="">Not recorded</option>
            {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Parts replaced" htmlFor="partsReplaced" className="sm:col-span-1">
          <Input id="partsReplaced" placeholder="Oil, oil filter, air filter" className="bg-white" {...register("partsReplaced")} />
        </Field>
      </FormSection>

      <FormSection
        title="Next service & warranty"
        description="These feed reminders. Leave blank to advance the linked schedule automatically."
      >
        <Field label="Next service date" htmlFor="nextServiceDate">
          <Input id="nextServiceDate" type="date" className="bg-white" {...register("nextServiceDate")} />
        </Field>
        <Field label="Next service odometer" htmlFor="nextServiceOdometer">
          <Input id="nextServiceOdometer" inputMode="decimal" placeholder="optional" className="bg-white" {...register("nextServiceOdometer")} />
        </Field>
        <Field label="Warranty until" htmlFor="warrantyUntil">
          <Input id="warrantyUntil" type="date" className="bg-white" {...register("warrantyUntil")} />
        </Field>
        <Field label="Warranty notes" htmlFor="warrantyNotes">
          <Input id="warrantyNotes" placeholder="Optional" className="bg-white" {...register("warrantyNotes")} />
        </Field>
        <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
          <Textarea id="notes" rows={3} placeholder="Anything worth remembering about this service." className="bg-white" {...register("notes")} />
        </Field>
      </FormSection>

      <FormSection
        title="Component replacement"
        description="Optional. Tracks tires, batteries and other parts without inventory management."
      >
        <Field label="Component" htmlFor="componentId">
          <NativeSelect id="componentId" {...register("componentId")}>
            <option value="">No component replaced</option>
            {components.map((component) => (
              <option key={component.id} value={component.id}>
                {component.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {componentId ? (
          <>
            <Field label="Brand" htmlFor="componentBrand">
              <Input id="componentBrand" placeholder="e.g. Michelin" className="bg-white" {...register("componentBrand")} />
            </Field>
            <Field label="Model / spec" htmlFor="componentModel">
              <Input id="componentModel" placeholder="e.g. Primacy 4 205/55 R16" className="bg-white" {...register("componentModel")} />
            </Field>
            <Field
              label="Warranty (months)"
              htmlFor="componentWarrantyMonths"
              hint="Starts from the service date."
            >
              <Input id="componentWarrantyMonths" inputMode="numeric" placeholder="12" className="bg-white" {...register("componentWarrantyMonths")} />
            </Field>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-soft sm:col-span-2">
              <Wrench className="size-3.5" />
              An odometer reading is required so the replacement appears in history.
            </p>
          </>
        ) : null}
      </FormSection>

      <FormSection title="Receipt" description="Attach a photo or PDF. Stored locally.">
        <div className="space-y-2 sm:col-span-2">
          {attachments.length > 0 && !removeReceipt ? (
            <ul className="space-y-2">
              {attachments.map((attachment) => (
                <li
                  key={attachment.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-canvas px-3 py-2"
                >
                  <a
                    href={attachment.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-w-0 items-center gap-2 text-xs font-medium text-brand hover:underline"
                  >
                    <Paperclip className="size-3.5 shrink-0" />
                    <span className="truncate">{attachment.originalName}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setRemoveReceipt(true)}
                    className="flex items-center gap-1 text-[11px] text-destructive hover:underline"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {removeReceipt ? (
            <p className="rounded-lg bg-[#FDF3E7] px-3 py-2 text-[11px] text-[#9A5B13]">
              The existing receipt will be removed when you save.
              <button type="button" className="ml-2 underline" onClick={() => setRemoveReceipt(false)}>
                Undo
              </button>
            </p>
          ) : null}
          <input
            type="file"
            name="receipt"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="block max-w-full text-xs text-slate-soft file:mr-3 file:rounded-lg file:border-0 file:bg-mint-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand"
          />
          <p className="text-[11px] text-slate-soft">JPEG, PNG, WebP or PDF up to 10 MB.</p>
        </div>
      </FormSection>

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="max-w-md text-[11px] text-slate-soft">
          Saving advances the linked schedule and updates the vehicle odometer when a
          reading is provided.
        </p>
        <FormActions
          pending={pending}
          submitLabel={mode === "create" ? "Save maintenance" : "Save changes"}
          cancelHref={mode === "create" ? "/maintenance" : `/expenses/${expenseId}`}
        />
      </div>
    </form>
  );
}
