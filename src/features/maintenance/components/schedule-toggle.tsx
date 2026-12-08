"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setScheduleActiveAction } from "@/features/maintenance/actions";

export function ScheduleToggle({
  scheduleId,
  isActive,
}: {
  scheduleId: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onToggle() {
    startTransition(async () => {
      const result = await setScheduleActiveAction(scheduleId, !isActive);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(isActive ? "Schedule paused" : "Schedule resumed");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-7 gap-1 text-[11px] text-slate-soft hover:bg-mint-50 hover:text-brand"
      onClick={onToggle}
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : isActive ? (
        <Pause className="size-3.5" />
      ) : (
        <Play className="size-3.5" />
      )}
      {isActive ? "Pause" : "Resume"}
    </Button>
  );
}
