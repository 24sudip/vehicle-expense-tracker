import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint-200 text-brand shadow-[0_10px_24px_-14px_rgba(0,0,0,0.6)]">
        <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true">
          <path
            d="M5 23 C 8 17, 12 15, 16 15 C 20 15, 24 17, 27 23"
            fill="none"
            stroke="#064E4A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M9 23 L11 17 C 11.6 15.4, 13 14.5, 14.6 14.4 L17.4 14.4 C 19 14.5, 20.4 15.4, 21 17 L23 23 Z"
            fill="#064E4A"
          />
          <circle cx="12.4" cy="23" r="2.1" fill="#CDEFD7" stroke="#064E4A" strokeWidth="1.4" />
          <circle cx="19.6" cy="23" r="2.1" fill="#CDEFD7" stroke="#064E4A" strokeWidth="1.4" />
          <path d="M16 8 C 18.5 8, 20 9.6, 20 11.5 C 20 13.4, 18.5 15, 16 15 C 13.5 15, 12 13.4, 12 11.5 C 12 9.6, 13.5 8, 16 8 Z" fill="#CDEFD7" opacity="0.5" />
        </svg>
      </div>
      {!compact ? (
        <div className="leading-tight">
          <p className="text-[17px] font-semibold tracking-tight text-white">DriveLedger</p>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-mint-200/70">
            Vehicle expenses
          </p>
        </div>
      ) : null}
    </div>
  );
}
