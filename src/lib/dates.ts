import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  endOfYear,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfYear,
  subMonths,
  subYears,
} from "date-fns";

export const DATE_ONLY_PATTERN = "yyyy-MM-dd";

let preferredDateFormat = "dd MMM yyyy";

/**
 * The app is single-user, so the saved display format is shared process-wide.
 * Server components read this after getSettings() resolves.
 */
export function setPreferredDateFormat(value: string | null | undefined): void {
  if (value?.trim()) preferredDateFormat = value;
}

export function getPreferredDateFormat(): string {
  return preferredDateFormat;
}

/** Convert a Date to UTC midnight so date-only values never shift by timezone. */
export function toDateOnly(value: Date | string): Date {
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) throw new Error("Invalid date");
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
}

export function parseDateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;
  const parsed = parseISO(value);
  if (!isValid(parsed)) return null;
  return toDateOnly(parsed);
}

export function todayDateOnly(): Date {
  return toDateOnly(new Date());
}

export function toDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return "";
  return format(date, DATE_ONLY_PATTERN);
}

export function formatDateOnly(
  value: Date | string | null | undefined,
  pattern = preferredDateFormat,
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return "—";
  return format(date, pattern);
}

export function formatDateTime(
  value: Date | string | null | undefined,
  pattern = "dd MMM yyyy, HH:mm",
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return "—";
  return format(date, pattern);
}

export type PeriodPreset =
  | "THIS_MONTH"
  | "LAST_MONTH"
  | "LAST_3_MONTHS"
  | "LAST_6_MONTHS"
  | "THIS_YEAR"
  | "LAST_YEAR"
  | "ALL_TIME"
  | "CUSTOM";

export const PERIOD_PRESETS: Array<{ value: PeriodPreset; label: string }> = [
  { value: "THIS_MONTH", label: "This month" },
  { value: "LAST_MONTH", label: "Last month" },
  { value: "LAST_3_MONTHS", label: "Last 3 months" },
  { value: "LAST_6_MONTHS", label: "Last 6 months" },
  { value: "THIS_YEAR", label: "This year" },
  { value: "LAST_YEAR", label: "Last year" },
  { value: "ALL_TIME", label: "All time" },
  { value: "CUSTOM", label: "Custom range" },
];

export type DateRange = {
  from: Date;
  to: Date;
  label: string;
  preset: PeriodPreset;
};

export function getPeriodRange(
  preset: PeriodPreset,
  today = todayDateOnly(),
  customFrom?: string | null,
  customTo?: string | null,
): DateRange {
  const end = toDateOnly(today);

  switch (preset) {
    case "THIS_MONTH":
      return {
        from: startOfMonth(end),
        to: end,
        label: format(end, "MMMM yyyy"),
        preset,
      };
    case "LAST_MONTH": {
      const start = startOfMonth(subMonths(end, 1));
      return {
        from: start,
        to: endOfMonth(start),
        label: format(start, "MMMM yyyy"),
        preset,
      };
    }
    case "LAST_3_MONTHS":
      return {
        from: startOfMonth(subMonths(end, 2)),
        to: end,
        label: "Last 3 months",
        preset,
      };
    case "LAST_6_MONTHS":
      return {
        from: startOfMonth(subMonths(end, 5)),
        to: end,
        label: "Last 6 months",
        preset,
      };
    case "THIS_YEAR":
      return {
        from: startOfYear(end),
        to: end,
        label: format(end, "yyyy"),
        preset,
      };
    case "LAST_YEAR": {
      const start = startOfYear(subYears(end, 1));
      return {
        from: start,
        to: endOfYear(start),
        label: format(start, "yyyy"),
        preset,
      };
    }
    case "CUSTOM": {
      const parsedFrom = parseDateOnly(customFrom);
      const parsedTo = parseDateOnly(customTo);
      const from = parsedFrom ?? startOfMonth(end);
      const to = parsedTo ?? end;
      const [safeFrom, safeTo] =
        from <= to ? [from, to] : [to, from];
      return {
        from: safeFrom,
        to: safeTo,
        label: `${format(safeFrom, getPreferredDateFormat())} – ${format(safeTo, getPreferredDateFormat())}`,
        preset,
      };
    }
    case "ALL_TIME":
    default:
      return {
        from: new Date(Date.UTC(2000, 0, 1)),
        to: end,
        label: "All time",
        preset: "ALL_TIME",
      };
  }
}

export function previousPeriod(range: DateRange): DateRange {
  const days = differenceInCalendarDays(range.to, range.from) + 1;
  const to = addDays(range.from, -1);
  const from = addDays(to, -(days - 1));
  return {
    from,
    to,
    label: "Previous period",
    preset: "CUSTOM",
  };
}

export function inclusiveDays(from: Date, to: Date): number {
  return Math.max(1, differenceInCalendarDays(to, from) + 1);
}

export function monthsInRange(from: Date, to: Date): number {
  return inclusiveDays(from, to) / 30.4375;
}

export function isWithinPeriod(
  date: Date | string,
  from: Date,
  to: Date,
): boolean {
  const value = typeof date === "string" ? parseISO(date) : date;
  return value >= from && value <= addDays(to, 1);
}
