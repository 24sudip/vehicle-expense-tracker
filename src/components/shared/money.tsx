import { formatMoney } from "@/lib/money";

export function Money({
  value,
  currency = "BDT",
  className,
  compact = false,
  decimals = false,
}: {
  value: bigint | number | string | null | undefined;
  currency?: string;
  className?: string;
  compact?: boolean;
  decimals?: boolean;
}) {
  return (
    <span className={className}>{formatMoney(value, currency, { compact, decimals })}</span>
  );
}
