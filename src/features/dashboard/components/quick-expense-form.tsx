"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createQuickExpenseAction } from "@/features/expenses/actions";
import type { QuickOption } from "../queries";

export function QuickExpenseForm({
  vehicles,
  categories,
  today,
  defaultVehicleId,
  currency,
}: {
  vehicles: QuickOption[];
  categories: QuickOption[];
  today: string;
  defaultVehicleId?: string | null;
  currency: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const initialVehicleId = vehicles.some((vehicle) => vehicle.id === defaultVehicleId)
    ? (defaultVehicleId as string)
    : (vehicles[0]?.id ?? "");
  const [vehicleId, setVehicleId] = useState(initialVehicleId);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");

  if (vehicles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-mint-50/60 p-6 text-center">
        <p className="text-sm font-medium text-ink">Add a vehicle first</p>
        <p className="mt-1 text-xs text-slate-soft">
          Expenses are always linked to a vehicle.
        </p>
        <Button asChild size="sm" className="mt-3 bg-brand text-white hover:bg-brand-deep">
          <Link href="/vehicles/new">Add vehicle</Link>
        </Button>
      </div>
    );
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await createQuickExpenseAction(formData);
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      toast.success("Expense added", {
        description: "Your dashboard and reports are up to date.",
      });
      formRef.current?.reset();
      setVehicleId(initialVehicleId);
      setCategoryId(categories[0]?.id ?? "");
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="quick-date" className="text-xs text-slate-soft">
            Date
          </Label>
          <Input
            id="quick-date"
            name="occurredOn"
            type="date"
            defaultValue={today}
            required
            className="h-9 bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quick-amount" className="text-xs text-slate-soft">
            Amount ({currency})
          </Label>
          <Input
            id="quick-amount"
            name="amount"
            inputMode="decimal"
            placeholder="1,250"
            required
            aria-invalid={Boolean(fieldErrors.amount)}
            className="h-9 bg-white"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-slate-soft">Vehicle</Label>
        <Select
          name="vehicleId"
          value={vehicleId}
          onValueChange={setVehicleId}
        >
          <SelectTrigger className="h-9 w-full bg-white" aria-label="Vehicle">
            <SelectValue placeholder="Choose a vehicle" />
          </SelectTrigger>
          <SelectContent>
            {vehicles.map((vehicle) => (
              <SelectItem key={vehicle.id} value={vehicle.id}>
                {vehicle.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-slate-soft">Category</Label>
        <Select
          name="categoryId"
          value={categoryId}
          onValueChange={setCategoryId}
        >
          <SelectTrigger className="h-9 w-full bg-white" aria-label="Category">
            <SelectValue placeholder="Choose a category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="quick-description" className="text-xs text-slate-soft">
          Note
        </Label>
        <Textarea
          id="quick-description"
          name="description"
          placeholder="What was this for?"
          rows={2}
          className="resize-none bg-white text-sm"
        />
        {fieldErrors.description ? (
          <p className="text-xs text-destructive">{fieldErrors.description[0]}</p>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-lg bg-[#FDE8E8] px-3 py-2 text-xs text-[#B23A3A]" role="alert">
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        className="h-9 w-full gap-1.5 bg-brand text-white hover:bg-brand-deep"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
        {pending ? "Saving\u2026" : "Add expense"}
      </Button>
      <p className="flex items-center justify-center gap-1 text-[11px] text-slate-soft">
        <Sparkles className="size-3" />
        Fuel and service entries use their dedicated forms.
      </p>
    </form>
  );
}
