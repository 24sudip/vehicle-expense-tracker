"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Gauge, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Field, NativeSelect } from "@/components/forms/field";
import { addOdometerAction } from "@/features/vehicles/actions";
import { toDateInput, todayDateOnly } from "@/lib/dates";

export function OdometerForm({
  vehicleId,
  unitLabel,
}: {
  vehicleId: string;
  unitLabel: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await addOdometerAction(vehicleId, formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Odometer reading recorded");
      setOpen(false);
      router.refresh();
    });
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" className="h-8 gap-1.5 bg-white" onClick={() => setOpen(true)}>
        <Gauge className="size-3.5" /> Add reading
      </Button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-xl space-y-3 rounded-xl border border-line bg-canvas p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={`Reading (${unitLabel})`} htmlFor="reading" required>
          <Input id="reading" name="reading" inputMode="decimal" placeholder="43,200" className="bg-white" required />
        </Field>
        <Field label="Date" htmlFor="recordedOn" required>
          <Input
            id="recordedOn"
            name="recordedOn"
            type="date"
            defaultValue={toDateInput(todayDateOnly())}
            className="bg-white"
            required
          />
        </Field>
        <Field label="Type" htmlFor="kind">
          <NativeSelect id="kind" name="kind" defaultValue="MANUAL">
            <option value="MANUAL">Normal reading</option>
            <option value="CORRECTION">Correction / reset</option>
          </NativeSelect>
        </Field>
      </div>
      <Field label="Note" htmlFor="note">
        <Textarea id="note" name="note" rows={2} placeholder="Optional note" className="bg-white" />
      </Field>
      {error ? (
        <p className="rounded-lg bg-[#FDE8E8] px-3 py-2 text-xs text-[#B23A3A]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={pending} className="gap-1.5 bg-brand text-white hover:bg-brand-deep">
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          Save reading
        </Button>
      </div>
    </form>
  );
}
