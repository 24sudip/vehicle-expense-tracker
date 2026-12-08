"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { setVehicleArchivedAction } from "@/features/vehicles/actions";

export function ArchiveVehicleButton({
  vehicleId,
  archived,
  vehicleName,
}: {
  vehicleId: string;
  archived: boolean;
  vehicleName: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const result = await setVehicleArchivedAction(vehicleId, !archived);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(archived ? "Vehicle restored" : "Vehicle archived");
      router.push(archived ? `/vehicles/${vehicleId}` : "/vehicles");
      router.refresh();
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-1.5 bg-white">
          {archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
          {archived ? "Restore" : "Archive"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {archived ? "Restore this vehicle?" : "Archive this vehicle?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {archived
              ? `${vehicleName} will appear in new-entry selectors again.`
              : `${vehicleName} will be hidden from new expenses, fuel entries and reminders. All existing history stays intact and you can restore it later.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={pending}
            className={archived ? "bg-brand text-white hover:bg-brand-deep" : ""}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {archived ? "Restore vehicle" : "Archive vehicle"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
