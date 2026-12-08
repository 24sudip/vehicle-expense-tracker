"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ErrorBanner,
  Field,
  FormActions,
  FormSection,
  NativeSelect,
} from "@/components/forms/field";
import {
  createVehicleAction,
  updateVehicleAction,
} from "@/features/vehicles/actions";
import {
  vehicleFormSchema,
  type VehicleFormValues,
} from "@/features/vehicles/schemas";
import {
  BODY_STYLE_LABELS,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  VEHICLE_CATEGORY_LABELS,
} from "@/lib/constants";

export type VehicleFormDefaults = Partial<Record<keyof VehicleFormValues, string>>;

export function VehicleForm({
  mode,
  vehicleId,
  defaults,
  photoUrl,
}: {
  mode: "create" | "edit";
  vehicleId?: string;
  defaults?: VehicleFormDefaults;
  photoUrl?: string | null;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(photoUrl ?? null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: {
      name: "",
      manufacturer: "",
      model: "",
      variant: "",
      category: "CAR",
      bodyStyle: "SEDAN",
      modelYear: "",
      registrationNumber: "",
      registrationDate: "",
      purchaseDate: "",
      purchasePrice: "",
      purchaseOdometer: "",
      currentOdometer: "",
      odometerDate: "",
      odometerIsCorrection: "",
      fuelType: "OCTANE",
      engineCapacityCc: "",
      batteryCapacityKwh: "",
      transmission: "",
      color: "",
      vin: "",
      engineNumber: "",
      insuranceExpiryDate: "",
      registrationExpiryDate: "",
      notes: "",
      removePhoto: "",
      ...defaults,
    },
  });

  const category = watch("category");
  const fuelType = watch("fuelType");
  const showBodyStyle =
    category === "CAR" || category === "PICKUP" || category === "VAN";
  const showEngine = fuelType !== "ELECTRIC";
  const showBattery = fuelType === "ELECTRIC" || fuelType === "HYBRID";

  function onPhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setRemovePhoto(false);
    if (!file) return;
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    if (removePhoto) formData.set("removePhoto", "1");
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createVehicleAction(formData)
          : await updateVehicleAction(vehicleId as string, formData);

      if (!result.ok) {
        setServerError(result.error);
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (key in values) {
            setError(key as keyof VehicleFormValues, {
              type: "server",
              message: messages[0],
            });
          }
        }
        return;
      }

      toast.success(mode === "create" ? "Vehicle added" : "Vehicle updated");
      router.push(`/vehicles/${result.data.id}`);
      router.refresh();
    });
  });

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4">
      <ErrorBanner message={serverError} />

      <FormSection
        title="Vehicle basics"
        description="Names and classifications used across the app."
      >
        <Field label="Nickname" htmlFor="name" error={errors.name?.message} required>
          <Input id="name" placeholder="e.g. Corolla GLi" className="bg-white" {...register("name")} />
        </Field>
        <Field label="Vehicle type" htmlFor="category" error={errors.category?.message} required>
          <NativeSelect id="category" {...register("category")}>
            {Object.entries(VEHICLE_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {showBodyStyle ? (
          <Field
            label="Body style"
            htmlFor="bodyStyle"
            hint="Sedan, SUV and hatchback are body styles, not separate vehicle types."
          >
            <NativeSelect id="bodyStyle" {...register("bodyStyle")}>
              <option value="">Choose a style</option>
              {Object.entries(BODY_STYLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
        <Field label="Manufacturer" htmlFor="manufacturer" error={errors.manufacturer?.message} required>
          <Input id="manufacturer" placeholder="Toyota" className="bg-white" {...register("manufacturer")} />
        </Field>
        <Field label="Model" htmlFor="model" error={errors.model?.message} required>
          <Input id="model" placeholder="Corolla" className="bg-white" {...register("model")} />
        </Field>
        <Field label="Variant" htmlFor="variant">
          <Input id="variant" placeholder="GLi 1.6" className="bg-white" {...register("variant")} />
        </Field>
        <Field label="Model year" htmlFor="modelYear" error={errors.modelYear?.message}>
          <Input id="modelYear" inputMode="numeric" placeholder="2020" className="bg-white" {...register("modelYear")} />
        </Field>
        <Field label="Colour" htmlFor="color">
          <Input id="color" placeholder="Pearl White" className="bg-white" {...register("color")} />
        </Field>
      </FormSection>

      <FormSection
        title="Registration & ownership"
        description="Identifiers and purchase details. Purchase price is not counted as an expense."
      >
        <Field label="Registration number" htmlFor="registrationNumber" error={errors.registrationNumber?.message}>
          <Input
            id="registrationNumber"
            placeholder="DHAKA METRO GA 11-2345"
            className="bg-white"
            {...register("registrationNumber")}
          />
        </Field>
        <Field label="Registration date" htmlFor="registrationDate">
          <Input id="registrationDate" type="date" className="bg-white" {...register("registrationDate")} />
        </Field>
        <Field label="Purchase date" htmlFor="purchaseDate">
          <Input id="purchaseDate" type="date" className="bg-white" {...register("purchaseDate")} />
        </Field>
        <Field label="Purchase price (BDT)" htmlFor="purchasePrice">
          <Input
            id="purchasePrice"
            inputMode="decimal"
            placeholder="2,950,000"
            className="bg-white"
            {...register("purchasePrice")}
          />
        </Field>
        <Field label="Odometer at purchase" htmlFor="purchaseOdometer">
          <Input
            id="purchaseOdometer"
            inputMode="decimal"
            placeholder="0"
            className="bg-white"
            {...register("purchaseOdometer")}
          />
        </Field>
        <Field label="VIN" htmlFor="vin">
          <Input id="vin" placeholder="Optional" className="bg-white" {...register("vin")} />
        </Field>
      </FormSection>

      <FormSection
        title="Technical details"
        description="Engine or battery details depend on the fuel type."
      >
        <Field label="Fuel type" htmlFor="fuelType" error={errors.fuelType?.message} required>
          <NativeSelect id="fuelType" {...register("fuelType")}>
            {Object.entries(FUEL_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {showEngine ? (
          <Field label="Engine capacity (cc)" htmlFor="engineCapacityCc">
            <Input
              id="engineCapacityCc"
              inputMode="numeric"
              placeholder="1598"
              className="bg-white"
              {...register("engineCapacityCc")}
            />
          </Field>
        ) : null}
        {showBattery ? (
          <Field label="Battery capacity (kWh)" htmlFor="batteryCapacityKwh">
            <Input
              id="batteryCapacityKwh"
              inputMode="decimal"
              placeholder="40"
              className="bg-white"
              {...register("batteryCapacityKwh")}
            />
          </Field>
        ) : null}
        <Field label="Transmission" htmlFor="transmission">
          <NativeSelect id="transmission" {...register("transmission")}>
            <option value="">Choose transmission</option>
            {Object.entries(TRANSMISSION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Engine number" htmlFor="engineNumber">
          <Input id="engineNumber" placeholder="Optional" className="bg-white" {...register("engineNumber")} />
        </Field>
      </FormSection>

      <FormSection
        title="Odometer & reminder dates"
        description="The odometer is built from readings. Add a correction only when the meter was reset or replaced."
      >
        <Field
          label={mode === "create" ? "Starting odometer" : "Current odometer"}
          htmlFor="currentOdometer"
          hint="Enter the reading shown on the meter."
        >
          <Input
            id="currentOdometer"
            inputMode="decimal"
            placeholder="42,800"
            className="bg-white"
            {...register("currentOdometer")}
          />
        </Field>
        <Field label="Reading date" htmlFor="odometerDate">
          <Input id="odometerDate" type="date" className="bg-white" {...register("odometerDate")} />
        </Field>
        {mode === "edit" ? (
          <Field
            label="Odometer correction"
            htmlFor="odometerIsCorrection"
            className="sm:col-span-2"
          >
            <label className="flex items-start gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-slate-soft">
              <Checkbox
                id="odometerIsCorrection"
                className="mt-0.5"
                checked={watch("odometerIsCorrection") === "on"}
                onCheckedChange={(checked) => {
                  const input = document.getElementById(
                    "odometerIsCorrection-hidden",
                  ) as HTMLInputElement | null;
                  if (input) input.value = checked ? "on" : "";
                }}
              />
              <input
                type="hidden"
                id="odometerIsCorrection-hidden"
                {...register("odometerIsCorrection")}
              />
              <span>
                This is a correction. The odometer was reset, replaced or the
                earlier reading was wrong.
              </span>
            </label>
          </Field>
        ) : null}
        <Field label="Insurance expiry" htmlFor="insuranceExpiryDate">
          <Input id="insuranceExpiryDate" type="date" className="bg-white" {...register("insuranceExpiryDate")} />
        </Field>
        <Field label="Registration expiry" htmlFor="registrationExpiryDate">
          <Input
            id="registrationExpiryDate"
            type="date"
            className="bg-white"
            {...register("registrationExpiryDate")}
          />
        </Field>
      </FormSection>

      <FormSection title="Photo & notes" description="A local photo helps you tell vehicles apart.">
        <div className="sm:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex h-28 w-44 items-center justify-center overflow-hidden rounded-xl bg-mint-50 ring-1 ring-line">
              {preview ? (
                <Image src={preview} alt="Vehicle preview" fill className="object-cover" unoptimized />
              ) : (
                <Camera className="size-6 text-slate-soft" />
              )}
            </div>
            <div className="space-y-2">
              <input
                ref={fileRef}
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={onPhotoChange}
                className="block w-full text-xs text-slate-soft file:mr-3 file:rounded-lg file:border-0 file:bg-mint-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand"
              />
              <p className="text-[11px] text-slate-soft">JPEG, PNG or WebP up to 5 MB.</p>
              {preview ? (
                <label className="flex items-center gap-2 text-[11px] text-slate-soft">
                  <Checkbox
                    checked={removePhoto}
                    onCheckedChange={(checked) => {
                      setRemovePhoto(Boolean(checked));
                      if (checked) {
                        if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
                        setPreview(null);
                        if (fileRef.current) fileRef.current.value = "";
                      }
                    }}
                  />
                  Remove current photo
                </label>
              ) : null}
            </div>
          </div>
        </div>
        <Field label="Notes" htmlFor="notes" className="sm:col-span-2">
          <Textarea id="notes" rows={3} placeholder="Anything worth remembering about this vehicle." className="bg-white" {...register("notes")} />
        </Field>
      </FormSection>

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="max-w-md text-[11px] text-slate-soft">
          Vehicle history is preserved forever. Archiving hides a vehicle from new
          entries but never deletes its expenses.
        </p>
        <FormActions
          pending={pending}
          submitLabel={mode === "create" ? "Add vehicle" : "Save changes"}
          cancelHref={mode === "create" ? "/vehicles" : `/vehicles/${vehicleId}`}
        />
      </div>
    </form>
  );
}
