export const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: "৳",
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

export const CURRENCY_LABELS: Record<string, string> = {
  BDT: "Bangladeshi Taka (BDT)",
  USD: "US Dollar (USD)",
  EUR: "Euro (EUR)",
  GBP: "British Pound (GBP)",
  INR: "Indian Rupee (INR)",
};

/** BDT and most supported currencies use two minor-unit decimals. */
const MINOR_UNITS: Record<string, number> = {
  BDT: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  INR: 2,
};

function decimalsFor(currency: string) {
  return MINOR_UNITS[currency] ?? 2;
}

/**
 * Parse a user-entered money string into integer minor units.
 * Accepts grouping separators, a currency symbol and comma decimals.
 */
export function parseMoneyToMinor(
  input: string | number,
  currency = "BDT",
): bigint {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new Error("Invalid amount");
    return BigInt(Math.round(input * 10 ** decimalsFor(currency)));
  }

  const decimals = decimalsFor(currency);
  let text = input.trim();
  if (!text) throw new Error("Amount is required");

  text = text.replace(/[৳$â‚¬Â£â‚¹\s]/g, "");
  // Treat a comma followed by exactly two digits as decimal separator.
  if (/,\d{2}$/.test(text) && !text.includes(".")) {
    text = text.replace(",", ".");
  }
  text = text.replace(/,/g, "");

  if (!/^\d*(\.\d{0,}$)?$/.test(text) || text === ".") {
    throw new Error("Enter a valid amount");
  }

  const [whole = "0", fraction = ""] = text.split(".");
  if (fraction.length > decimals) {
    throw new Error(`Use at most ${decimals} decimal places`);
  }
  const padded = fraction.padEnd(decimals, "0");
  return BigInt(whole || "0") * BigInt(10 ** decimals) + BigInt(padded || "0");
}

export function minorToDecimalString(
  amount: bigint | number | string,
  currency = "BDT",
): string {
  const minor = typeof amount === "bigint" ? amount : BigInt(amount);
  const decimals = decimalsFor(currency);
  const factor = 10n ** BigInt(decimals);
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const whole = abs / factor;
  const fraction = abs % factor;
  const fractionText =
    decimals > 0 ? "." + fraction.toString().padStart(decimals, "0") : "";
  return `${negative ? "-" : ""}${whole.toString()}${fractionText}`;
}

export function minorToNumber(amount: bigint | number | string): number {
  return Number(minorToDecimalString(amount));
}

export function formatMoney(
  amount: bigint | number | string | null | undefined,
  currency = "BDT",
  options: { withSymbol?: boolean; compact?: boolean; decimals?: boolean } = {},
): string {
  if (amount === null || amount === undefined) return "—";
  const { withSymbol = true, compact = false, decimals = false } = options;
  const value = minorToNumber(amount);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals ? decimalsFor(currency) : 0,
    maximumFractionDigits: decimals ? decimalsFor(currency) : 2,
    notation: compact ? "compact" : "standard",
    maximumSignificantDigits: compact ? 3 : undefined,
  }).format(value);
  if (!withSymbol) return formatted;
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  return `${symbol} ${formatted}`;
}

export function formatMinorAmountForInput(
  amount: bigint | number | string | null | undefined,
  currency = "BDT",
): string {
  if (amount === null || amount === undefined) return "";
  return minorToDecimalString(amount, currency);
}

export function sumMinor(values: Array<bigint | number | string>): bigint {
  return values.reduce<bigint>((total, value) => {
    return total + (typeof value === "bigint" ? value : BigInt(value));
  }, 0n);
}
