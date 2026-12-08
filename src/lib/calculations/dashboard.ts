import {
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  format,
} from "date-fns";

export type OdometerReading = {
  vehicleId: string;
  date: Date;
  odometerKm: number;
};

/**
 * Sum positive odometer differences whose later reading falls inside the
 * selected period. Corrections/resets (negative differences) break the run.
 */
export function computeRecordedDistance(
  readings: OdometerReading[],
  from: Date,
  to: Date,
): number {
  const byVehicle = new Map<string, OdometerReading[]>();
  for (const reading of readings) {
    if (reading.date > to) continue;
    const list = byVehicle.get(reading.vehicleId) ?? [];
    list.push(reading);
    byVehicle.set(reading.vehicleId, list);
  }

  let total = 0;
  for (const list of byVehicle.values()) {
    list.sort((a, b) => {
      if (a.date.getTime() !== b.date.getTime()) {
        return a.date.getTime() - b.date.getTime();
      }
      return a.odometerKm - b.odometerKm;
    });
    for (let i = 1; i < list.length; i += 1) {
      const previous = list[i - 1];
      const current = list[i];
      const diff = current.odometerKm - previous.odometerKm;
      if (diff > 0 && current.date >= from) total += diff;
    }
  }
  return total;
}

export type TrendBucket = {
  key: string;
  label: string;
  from: Date;
  to: Date;
};

export function buildTrendBuckets(from: Date, to: Date): {
  granularity: "day" | "week" | "month";
  buckets: TrendBucket[];
} {
  const days = differenceInCalendarDays(to, from) + 1;

  if (days <= 31) {
    return {
      granularity: "day",
      buckets: eachDayOfInterval({ start: from, end: to }).map((date) => ({
        key: format(date, "yyyy-MM-dd"),
        label: format(date, "dd MMM"),
        from: date,
        to: date,
      })),
    };
  }

  if (days <= 140) {
    return {
      granularity: "week",
      buckets: eachWeekOfInterval(
        { start: from, end: to },
        { weekStartsOn: 1 },
      ).map((start) => {
        const weekEnd = endOfWeek(start, { weekStartsOn: 1 });
        return {
          key: format(start, "yyyy-MM-dd"),
          label: format(start, "dd MMM"),
          from: start < from ? from : start,
          to: weekEnd > to ? to : weekEnd,
        };
      }),
    };
  }

  return {
    granularity: "month",
    buckets: eachMonthOfInterval({ start: from, end: to }).map((monthStart) => {
      const monthEnd = endOfMonth(monthStart);
      return {
        key: format(monthStart, "yyyy-MM"),
        label: format(monthStart, "MMM yy"),
        from: monthStart < from ? from : monthStart,
        to: monthEnd > to ? to : monthEnd,
      };
    }),
  };
}

export function bucketForDate(date: Date, buckets: TrendBucket[]): string | null {
  for (const bucket of buckets) {
    if (date >= bucket.from && date <= bucket.to) return bucket.key;
  }
  return null;
}

export function percentageChange(
  current: number,
  previous: number,
): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
