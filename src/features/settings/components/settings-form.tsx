"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  ErrorBanner,
  Field,
  FormSection,
  NativeSelect,
} from "@/components/forms/field";
import { CURRENCY_LABELS } from "@/lib/money";
import { DASHBOARD_RANGE_LABELS } from "@/lib/constants";
import { updateSettingsAction } from "@/features/settings/actions";
import type { SettingsDTO } from "@/lib/server/settings";

const DATE_FORMAT_OPTIONS = [
  { value: "dd MMM yyyy", label: "31 Dec 2026" },
  { value: "dd/MM/yyyy", label: "31/12/2026" },
  { value: "yyyy-MM-dd", label: "2026-12-31" },
  { value: "MMM d, yyyy", label: "Dec 31, 2026" },
];

export function SettingsForm({
  settings,
  vehicles,
  financialDataExists,
}: {
  settings: SettingsDTO;
  vehicles: Array<{ id: string; name: string }>;
  financialDataExists: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateSettingsAction(formData);
      if (!result.ok) {
        setServerError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      toast.success("Settings saved");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ErrorBanner message={serverError} />

      <FormSection
        title="Profile"
        description="Only used to greet you on the dashboard. No account or login exists."
      >
        <Field label="Your name" htmlFor="ownerName" error={fieldErrors.ownerName?.[0]}>
          <Input
            id="ownerName"
            name="ownerName"
            defaultValue={settings.ownerName ?? ""}
            placeholder="e.g. Rafi"
            className="bg-white"
          />
        </Field>
        <Field label="Default vehicle" htmlFor="defaultVehicleId">
          <NativeSelect
            id="defaultVehicleId"
            name="defaultVehicleId"
            defaultValue={settings.defaultVehicleId ?? ""}
          >
            <option value="">First active vehicle</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </FormSection>

      <FormSection
        title="Currency & formats"
        description={
          financialDataExists
            ? "Currency is locked because financial records already exist. Units and formats can still change."
            : "Currency can be changed until the first financial record is saved."
        }
      >
        <Field label="Currency" htmlFor="baseCurrency">
          {financialDataExists ? (
            <input type="hidden" name="baseCurrency" value={settings.baseCurrency} />
          ) : null}
          <NativeSelect
            id="baseCurrency"
            name={financialDataExists ? undefined : "baseCurrency"}
            defaultValue={settings.baseCurrency}
            disabled={financialDataExists}
          >
            {Object.entries(CURRENCY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Date format" htmlFor="dateFormat">
          <NativeSelect id="dateFormat" name="dateFormat" defaultValue={settings.dateFormat}>
            {DATE_FORMAT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Distance unit" htmlFor="distanceUnit">
          <NativeSelect id="distanceUnit" name="distanceUnit" defaultValue={settings.distanceUnit}>
            <option value="KM">Kilometres (km)</option>
            <option value="MI">Miles (mi)</option>
          </NativeSelect>
        </Field>
        <Field label="Fuel economy unit" htmlFor="fuelEconomyUnit">
          <NativeSelect
            id="fuelEconomyUnit"
            name="fuelEconomyUnit"
            defaultValue={settings.fuelEconomyUnit}
          >
            <option value="KM_PER_LITRE">km/L</option>
            <option value="LITRES_PER_100KM">L/100 km</option>
          </NativeSelect>
        </Field>
      </FormSection>

      <FormSection
        title="Dashboard & reminders"
        description="These change what you see first and when a schedule is flagged as due soon."
      >
        <Field label="Default dashboard period" htmlFor="defaultDashboardRange">
          <NativeSelect
            id="defaultDashboardRange"
            name="defaultDashboardRange"
            defaultValue={settings.defaultDashboardRange}
          >
            {Object.entries(DASHBOARD_RANGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Reminder lead time (days)" htmlFor="reminderLeadDays">
          <Input
            id="reminderLeadDays"
            name="reminderLeadDays"
            type="number"
            min={1}
            max={120}
            defaultValue={settings.reminderLeadDays}
            className="bg-white"
          />
        </Field>
        <Field label="Reminder lead distance (km)" htmlFor="reminderLeadKm">
          <Input
            id="reminderLeadKm"
            name="reminderLeadKm"
            type="number"
            min={50}
            max={10000}
            defaultValue={settings.reminderLeadKm}
            className="bg-white"
          />
        </Field>
      </FormSection>

      <div className="flex items-center justify-end rounded-2xl bg-white p-4 ring-1 ring-line">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
