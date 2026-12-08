export type FuelEntry = {
  id: string;
  vehicleId: string;
  date: Date;
  odometerKm: number | null;
  quantity: number;
  unit: string;
  fillType: string;
  fuelType: string;
};

export type FuelSegment = {
  vehicleId: string;
  startEntryId: string;
  endEntryId: string;
  startDate: Date;
  endDate: Date;
  distanceKm: number;
  fuelUsed: number;
  unit: string;
  kmPerLitre: number;
};

export type VehicleMileage = {
  vehicleId: string;
  segments: FuelSegment[];
  totalDistanceKm: number;
  totalFuel: number;
  kmPerLitre: number | null;
  evDistanceKm: number;
  evEnergy: number;
  kwhPer100Km: number | null;
  hasEnoughData: boolean;
  hasPartialData: boolean;
};

export function computeVehicleMileage(entries: FuelEntry[]): VehicleMileage {
  const sorted = [...entries].sort((a, b) => {
    const odoA = a.odometerKm ?? Number.POSITIVE_INFINITY;
    const odoB = b.odometerKm ?? Number.POSITIVE_INFINITY;
    if (odoA !== odoB) return odoA - odoB;
    return a.date.getTime() - b.date.getTime();
  });

  const segments: FuelSegment[] = [];
  let start: FuelEntry | null = null;
  let accumulated: FuelEntry[] = [];
  let hasPartialData = false;

  for (const entry of sorted) {
    if (entry.unit === "KWH") {
      continue;
    }
    if (entry.odometerKm === null) {
      start = null;
      accumulated = [];
      hasPartialData = true;
      continue;
    }

    if (start && entry.odometerKm <= (start.odometerKm ?? 0)) {
      // Odometer reset or correction breaks the monotonic run.
      start = null;
      accumulated = [];
      hasPartialData = true;
      if (entry.fillType === "FULL") {
        start = entry;
        accumulated = [];
      }
      continue;
    }

    if (entry.fillType === "UNKNOWN") {
      start = null;
      accumulated = [];
      hasPartialData = true;
      continue;
    }

    if (!start) {
      if (entry.fillType === "FULL") {
        start = entry;
        accumulated = [];
      }
      continue;
    }

    accumulated.push(entry);

    if (entry.fillType === "FULL") {
      const fuelUsed = accumulated.reduce((sum, item) => sum + item.quantity, 0);
      const distanceKm = (entry.odometerKm ?? 0) - (start.odometerKm ?? 0);
      if (
        fuelUsed > 0 &&
        distanceKm > 0 &&
        accumulated.every((item) => item.unit === entry.unit)
      ) {
        segments.push({
          vehicleId: entry.vehicleId,
          startEntryId: start.id,
          endEntryId: entry.id,
          startDate: start.date,
          endDate: entry.date,
          distanceKm,
          fuelUsed,
          unit: entry.unit,
          kmPerLitre: distanceKm / fuelUsed,
        });
      } else {
        hasPartialData = true;
      }
      start = entry;
      accumulated = [];
    }
  }

  const totalDistanceKm = segments.reduce((sum, item) => sum + item.distanceKm, 0);
  const totalFuel = segments.reduce((sum, item) => sum + item.fuelUsed, 0);

  // EV estimate: energy added between consecutive odometer-bearing sessions.
  const evEntries = sorted.filter((entry) => entry.unit === "KWH" && entry.odometerKm !== null);
  let evDistanceKm = 0;
  let evEnergy = 0;
  for (let i = 1; i < evEntries.length; i += 1) {
    const previous = evEntries[i - 1];
    const current = evEntries[i];
    const distance = (current.odometerKm ?? 0) - (previous.odometerKm ?? 0);
    if (distance > 0) {
      evDistanceKm += distance;
      evEnergy += current.quantity;
    }
  }

  return {
    vehicleId: entries[0]?.vehicleId ?? "",
    segments,
    totalDistanceKm,
    totalFuel,
    kmPerLitre: totalFuel > 0 ? totalDistanceKm / totalFuel : null,
    evDistanceKm,
    evEnergy,
    kwhPer100Km:
      evDistanceKm > 0 ? (evEnergy / evDistanceKm) * 100 : null,
    hasEnoughData: segments.length > 0 || evDistanceKm > 0,
    hasPartialData,
  };
}

export function computeFleetMileage(entries: FuelEntry[]): {
  kmPerLitre: number | null;
  totalDistanceKm: number;
  totalFuel: number;
  evKwhPer100Km: number | null;
  hasEnoughData: boolean;
} {
  const byVehicle = new Map<string, FuelEntry[]>();
  for (const entry of entries) {
    const list = byVehicle.get(entry.vehicleId) ?? [];
    list.push(entry);
    byVehicle.set(entry.vehicleId, list);
  }

  let distance = 0;
  let fuel = 0;
  let evDistance = 0;
  let evEnergy = 0;

  for (const vehicleEntries of byVehicle.values()) {
    const mileage = computeVehicleMileage(vehicleEntries);
    distance += mileage.totalDistanceKm;
    fuel += mileage.totalFuel;
    evDistance += mileage.evDistanceKm;
    evEnergy += mileage.evEnergy;
  }

  return {
    kmPerLitre: fuel > 0 ? distance / fuel : null,
    totalDistanceKm: distance,
    totalFuel: fuel,
    evKwhPer100Km: evDistance > 0 ? (evEnergy / evDistance) * 100 : null,
    hasEnoughData: distance > 0 || evDistance > 0,
  };
}
