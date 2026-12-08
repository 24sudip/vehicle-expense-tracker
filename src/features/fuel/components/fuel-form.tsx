"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Fuel, Paperclip, Trash2 } from "lucide-react";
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
import { FILL_TYPE_LABELS, FUEL_TYPE_LABELS, PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { FUEL_UNIT_LABELS } from "@/lib/units";
import { CURRENCY_SYMBOLS, formatMoney } from "@/lib/money";
import {
  createFuelEntryAction,
  updateFuelEntryAction,
} from "@/features/fuel/actions";
import { fuelFormSchema, type FuelFormValues } from "@/features/fuel/schemas";

type VehicleChoice = {
  id: string;
  name: string;
  fuelType: string;
  currentOdometerKm: number;
};

type Subcategory = { id: string; name: string };

export function FuelForm({
  mode,
  expenseId,
  vehicles,
  subcategories,
  currency,
  distanceUnit,
  defaults,
  attachments = [],
}: {
  mode: "create" | "edit";
  expenseId?: string;
  vehicles: VehicleChoice[];
  subcategories: Subcategory[];
  currency: string;
  distanceUnit: "KM" | "MI";
  defaults?: Partial<FuelFormValues>;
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
    setValue,
    setError,
    formState: { errors },
  } = useForm<FuelFormValues>({
    resolver: zodResolver(fuelFormSchema),
    defaultValues: {
      vehicleId: vehicles[0]?.id ?? "",
      occurredOn: defaults?.occurredOn ?? "",
      amount: "",
      quantity: "",
      unit: "LITRE",
      unitPrice: "",
      fillType: "FULL",
      fuelType: vehicles[0]?.fuelType ?? "OCTANE",
      odometer: "",
      vendor: "",
      paymentMethod: "",
      notes: "",
      subcategoryId: "",
      removeReceipt: "",
      ...defaults,
    },
  });

  const vehicleId = watch("vehicleId");
  const amount = watch("amount");
  const quantity = watch("quantity");
  const unit = watch("unit");

  const selectedVehicle = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === vehicleId),
    [vehicles, vehicleId],
  );

  const computedPrice = useMemo(() => {
    const amountNumber = Number(String(amount).replace(/,/g, ""));
    const quantityNumber = Number(String(quantity).replace(/,/g, ""));
    if (
      !Number.isFinite(amountNumber) ||
      !Number.isFinite(quantityNumber) ||
      amountNumber <= 0 ||
      quantityNumber <= 0
    ) {
      return null;
    }
    return amountNumber / quantityNumber;
  }, [amount, quantity]);

  function onSubmit(values: FuelFormValues) {
    setServerError(null);
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    if (removeReceipt) formData.set("removeReceipt", "1");
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createFuelEntryAction(formData)
          : await updateFuelEntryAction(expenseId as string, formData);

      if (!result.ok) {
        setServerError(result.error);
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (key in values) {
            setError(key as keyof FuelFormValues, {
              type: "server",
              message: messages[0],
            });
          }
        }
        return;
      }
      toast.success(mode === "create" ? "Fuel entry saved" : "Fuel entry updated");
      router.push(mode === "create" ? "/fuel" : `/expenses/${expenseId}`);
      router.refresh();
    });
  }

  if (vehicles.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-mint-50/60 p-8 text-center">
        <p className="text-sm font-semibold text-ink">Add a vehicle first</p>
        <p className="mt-1 text-xs text-slate-soft">Fuel entries need a vehicle.</p>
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
        title="Fill-up"
        description="Full tanks give the most accurate mileage. Partial fills are recorded and accounted for."
      >
        <Field label="Vehicle" htmlFor="vehicleId" error={errors.vehicleId?.message} required>
          <NativeSelect
            id="vehicleId"
            {...register("vehicleId", {
              onChange: (event) => {
                const vehicle = vehicles.find((item) => item.id === event.target.value);
                if (vehicle) setValue("fuelType", vehicle.fuelType);
              },
            })}
          >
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
        <Field
          label={`Odometer (${distanceUnit === "MI" ? "mi" : "km"})`}
          htmlFor="odometer"
          error={errors.odometer?.message}
          hint={
            selectedVehicle
              ? `Latest known: ${Math.round(selectedVehicle.currentOdometerKm).toLocaleString("en-US")} km`
              : undefined
          }
          required
        >
          <Input id="odometer" inputMode="decimal" placeholder="42,800" className="bg-white" {...register("odometer")} />
        </Field>
        <Field label="Fuel type" htmlFor="fuelType" error={errors.fuelType?.message} required>
          <NativeSelect id="fuelType" {...register("fuelType")}>
            {Object.entries(FUEL_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Quantity" htmlFor="quantity" error={errors.quantity?.message} required>
          <Input id="quantity" inputMode="decimal" placeholder="35.5" className="bg-white" {...register("quantity")} />
        </Field>
        <Field label="Unit" htmlFor="unit" error={errors.unit?.message} required>
          <NativeSelect id="unit" {...register("unit")}>
            {Object.entries(FUEL_UNIT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field
          label={`Total cost (${currency})`}
          htmlFor="amount"
          error={errors.amount?.message}
          required
        >
          <Input id="amount" inputMode="decimal" placeholder="4,500" className="bg-white" {...register("amount")} />
        </Field>
        <Field
          label={`Price per ${unit === "KWH" ? "kWh" : "unit"}`}
          htmlFor="unitPrice"
          hint={
            computedPrice !== null
              ? `Computed from total: ${CURRENCY_SYMBOLS[currency] ?? currency} ${computedPrice.toFixed(2)}`
              : "Optional — computed from the total if left blank."
          }
        >
          <Input id="unitPrice" inputMode="decimal" placeholder="optional" className="bg-white" {...register("unitPrice")} />
        </Field>
        <Field
          label="Fill type"
          htmlFor="fillType"
          className="sm:col-span-2"
          hint="A full tank closes a mileage segment. Partial fills are added to the next full-tank segment."
        >
          <NativeSelect id="fillType" {...register("fillType")}>
            {Object.entries(FILL_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FormSection>

      <FormSection title="Station & notes" description="Optional details for your records.">
        <Field label="Station / vendor" htmlFor="vendor" error={errors.vendor?.message}>
          <Input id="vendor" placeholder="e.g. Padma Oil, Dhanmondi" className="bg-white" {...register("vendor")} />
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
        {subcategories.length > 0 ? (
          <Field label="Fuel category" htmlFor="subcategoryId">
            <NativeSelect id="subcategoryId" {...register("subcategoryId")}>
              <option value="">Not specified</option>
              {subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
        <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
          <Textarea id="notes" rows={3} placeholder="Pump, price change, anything worth remembering." className="bg-white" {...register("notes")} />
        </Field>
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
              <button
                type="button"
                className="ml-2 underline"
                onClick={() => setRemoveReceipt(false)}
              >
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

      <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-[11px] text-slate-soft">
          <Fuel className="size-3.5 text-brand" />
          {computedPrice !== null
            ? `${formatMoney(BigInt(Math.round(computedPrice * 100)), currency, { decimals: true })} per ${
                unit === "KWH" ? "kWh" : "unit"
              }`
            : "Enter a total and quantity to see the unit price."}
        </p>
        <FormActions
          pending={pending}
          submitLabel={mode === "create" ? "Save fuel entry" : "Save changes"}
          cancelHref={mode === "create" ? "/fuel" : `/expenses/${expenseId}`}
        />
      </div>
    </form>
  );
}
