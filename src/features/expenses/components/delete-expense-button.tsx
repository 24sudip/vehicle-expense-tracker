"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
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
} from "@/components/ui/alert-dialog";
import { deleteExpenseAction } from "@/features/expenses/actions";

export function DeleteExpenseButton({
  expenseId,
  redirectTo = "/expenses",
}: {
  expenseId: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    startTransition(async () => {
      const result = await deleteExpenseAction(expenseId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Expense deleted");
      setOpen(false);
      router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9 gap-1.5 border-[#F6C7C7] bg-white text-[#B23A3A] hover:bg-[#FDE8E8]"
        onClick={() => setOpen(true)}
      >
        <Trash2 className="size-4" /> Delete
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the expense and any receipt attached to it.
              This cannot be undone. If this is fuel or maintenance, its linked
              detail record is removed too.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                onConfirm();
              }}
              disabled={pending}
              className="bg-[#B23A3A] text-white hover:bg-[#8f2f2f]"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              Delete expense
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
