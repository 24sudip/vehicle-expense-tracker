import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Tone = "overdue" | "soon" | "upcoming" | "ok" | "demo" | "archived" | "muted";

const TONES: Record<Tone, string> = {
  overdue: "bg-[#FDE8E8] text-[#B23A3A] ring-[#F6C7C7]",
  soon: "bg-peach-100 text-[#A96422] ring-[#F8D9B7]",
  upcoming: "bg-sky-100 text-[#2E6C96] ring-[#CBE4F6]",
  ok: "bg-mint-100 text-brand ring-mint-200",
  demo: "bg-lavender-100 text-[#6B4FA0] ring-[#DFCFF7]",
  archived: "bg-muted text-slate-soft ring-line",
  muted: "bg-muted text-slate-soft ring-line",
};

export function StatusBadge({
  tone = "muted",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rounded-full border-transparent px-2.5 py-0.5 text-[11px] font-semibold",
        TONES[tone],
        className,
      )}
    >
      {children}
    </Badge>
  );
}
