"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Paperclip, Trash2 } from "lucide-react";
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
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import {
  createExpenseAction,
  updateExpenseAction,
} from "@/features/expenses/actions";
import {
  expenseFormSchema,
  type ExpenseFormValues,
} from "@/features/expenses/schemas";
import type { CategoryOption } from "@/lib/server/lookups";

export type ExpenseAttachment = {
  id: string;
  url: string;
  originalName: string;
};

export function ExpenseForm({
  mode,
  expenseId,
  currency,
  distanceUnit,
  vehicles,
  categories,
  defaults,
  attachments = [],
}: {
  mode: "create" | "edit";
  expenseId?: string;
  currency: string;
  distanceUnit: "KM" | "MI";
  vehicles: Array<{ id: string; name: string }>;
  categories: CategoryOption[];
  defaults?: Partial<ExpenseFormValues>;
  attachments?: ExpenseAttachment[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      vehicleId: vehicles[0]?.id ?? "",
      categoryId: categories[0]?.id ?? "",
      subcategoryId: "",
      occurredOn: defaults?.occurredOn ?? "",
      amount: "",
      description: "",
      odometer: "",
      vendor: "",
      paymentMethod: "",
      notes: "",
      tags: "",
      isRecurring: "",
      removeReceipt: "",
      ...defaults,
    },
  });

  const categoryId = watch("categoryId");
  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === categoryId),
    [categories, categoryId],
  );

  function onSubmit(values: ExpenseFormValues) {
    setServerError(null);
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    if (removeReceipt) formData.set("removeReceipt", "1");
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createExpenseAction(formData)
          : await updateExpenseAction(expenseId as string, formData);

      if (!result.ok) {
        setServerError(result.error);
        for (const [key, messages] of Object.entries(result.fieldErrors ?? {})) {
          if (key in values) {
            setError(key as keyof ExpenseFormValues, {
              type: "server",
              message: messages[0],
            });
          }
        }
        return;
      }
      toast.success(mode === "create" ? "Expense saved" : "Expense updated");
      router.push(`/expenses/${result.data.id}`);
      router.refresh();
    });
  }

  if (vehicles.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-mint-50/60 p-8 text-center">
        <p className="text-sm font-semibold text-ink">Add a vehicle first</p>
        <p className="mt-1 text-xs text-slate-soft">
          Every expense belongs to a vehicle in your garage.
        </p>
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
        title="What did you pay for?"
        description="Fuel and maintenance should use their dedicated forms so their details stay linked."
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
        <Field label="Category" htmlFor="categoryId" error={errors.categoryId?.message} required>
          <NativeSelect id="categoryId" {...register("categoryId")}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={`Amount (${currency})`} htmlFor="amount" error={errors.amount?.message} required>
          <Input
            id="amount"
            inputMode="decimal"
            placeholder="1,250"
            className="bg-white"
            {...register("amount")}
          />
        </Field>
        {selectedCategory?.subcategories.length ? (
          <Field label="Subcategory" htmlFor="subcategoryId" className="sm:col-span-2">
            <NativeSelect id="subcategoryId" {...register("subcategoryId")}>
              <option value="">No subcategory</option>
              {selectedCategory.subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        ) : null}
        <Field
          label="Description"
          htmlFor="description"
          error={errors.description?.message}
          className="sm:col-span-2"
        >
          <Input
            id="description"
            placeholder="e.g. Annual fitness renewal"
            className="bg-white"
            {...register("description")}
          />
        </Field>
      </FormSection>

      <FormSection
        title="Details"
        description="Optional, but they make reports and search more useful."
      >
        <Field label="Vendor / workshop" htmlFor="vendor" error={errors.vendor?.message}>
          <Input id="vendor" placeholder="e.g. Rahim Motors" className="bg-white" {...register("vendor")} />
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
        <Field
          label={`Odometer (${distanceUnit === "MI" ? "mi" : "km"})`}
          htmlFor="odometer"
          error={errors.odometer?.message}
          hint="Feeds distance tracking. Leave blank for non-driving costs."
        >
          <Input id="odometer" inputMode="decimal" placeholder="42,800" className="bg-white" {...register("odometer")} />
        </Field>
        <Field label="Tags" htmlFor="tags" error={errors.tags?.message} hint="Comma-separated, e.g. highway, monsoon">
          <Input id="tags" placeholder="optional" className="bg-white" {...register("tags")} />
        </Field>
        <Field label="Notes" htmlFor="notes" error={errors.notes?.message} className="sm:col-span-2">
          <Textarea id="notes" rows={3} placeholder="Anything worth remembering." className="bg-white" {...register("notes")} />
        </Field>
        <div className="sm:col-span-2">
          <label className="flex items-center gap-2 text-xs text-slate-soft">
            <input type="hidden" {...register("isRecurring")} />
            <Checkbox
              checked={watch("isRecurring") === "on"}
              onCheckedChange={(checked) => {
                const hidden = formRef.current?.querySelector<HTMLInputElement>(
                  'input[name="isRecurring"]',
                );
                if (hidden) hidden.value = checked ? "on" : "";
              }}
            />
            This is a recurring expense (informational only)
          </label>
        </div>
      </FormSection>

      <FormSection title="Receipt" description="Attach a photo or PDF of the receipt. Stored locally only.">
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
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              name="receipt"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => {
                setFileName(event.target.files?.[0]?.name ?? null);
                setRemoveReceipt(false);
              }}
              className="block max-w-full text-xs text-slate-soft file:mr-3 file:rounded-lg file:border-0 file:bg-mint-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand"
            />
            {fileName ? (
              <span className="flex items-center gap-1 text-[11px] text-slate-soft">
                <ImagePlus className="size-3.5" /> {fileName}
              </span>
            ) : null}
          </div>
          <p className="text-[11px] text-slate-soft">JPEG, PNG, WebP or PDF up to 10 MB.</p>
        </div>
      </FormSection>

      {mode === "edit" && attachments.length > 0 ? (
        <p className="text-[11px] text-slate-soft">
          Receipt files are private to this machine and included in backups.
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
        <p className="max-w-md text-[11px] text-slate-soft">
          Amounts are stored exactly in minor units, so reports never drift from
          rounding. Fuel and maintenance entries should be added from their own
          pages.
        </p>
        <FormActions
          pending={pending}
          submitLabel={mode === "create" ? "Save expense" : "Save changes"}
          cancelHref={mode === "create" ? "/expenses" : `/expenses/${expenseId}`}
        />
      </div>
    </form>
  );
}
