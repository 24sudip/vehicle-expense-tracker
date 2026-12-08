export const KM_PER_MILE = 1.609344;

export function kmToDisplay(km: number, unit: "KM" | "MI"): number {
  return unit === "MI" ? km / KM_PER_MILE : km;
}

export function displayToKm(value: number, unit: "KM" | "MI"): number {
  return unit === "MI" ? value * KM_PER_MILE : value;
}

export function distanceLabel(unit: "KM" | "MI"): string {
  return unit === "MI" ? "mi" : "km";
}

export function formatDistance(
  km: number | null | undefined,
  unit: "KM" | "MI" = "KM",
): string {
  if (km === null || km === undefined || !Number.isFinite(km)) return "—";
  const value = kmToDisplay(km, unit);
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(value)} ${distanceLabel(unit)}`;
}

export function formatOdometer(
  km: number | null | undefined,
  unit: "KM" | "MI" = "KM",
): string {
  if (km === null || km === undefined || !Number.isFinite(km)) return "—";
  const value = kmToDisplay(km, unit);
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)} ${distanceLabel(unit)}`;
}

export function kmPerLitreToL100(kmPerLitre: number): number {
  return kmPerLitre > 0 ? 100 / kmPerLitre : 0;
}

export function formatFuelEconomy(
  kmPerLitre: number | null | undefined,
  unit: "KM_PER_LITRE" | "LITRES_PER_100KM" = "KM_PER_LITRE",
): string {
  if (
    kmPerLitre === null ||
    kmPerLitre === undefined ||
    !Number.isFinite(kmPerLitre) ||
    kmPerLitre <= 0
  ) {
    return "—";
  }
  if (unit === "LITRES_PER_100KM") {
    return `${kmPerLitreToL100(kmPerLitre).toFixed(1)} L/100 km`;
  }
  return `${kmPerLitre.toFixed(1)} km/L`;
}

export function formatEvEfficiency(
  kwhPer100Km: number | null | undefined,
): string {
  if (
    kwhPer100Km === null ||
    kwhPer100Km === undefined ||
    !Number.isFinite(kwhPer100Km) ||
    kwhPer100Km <= 0
  ) {
    return "—";
  }
  return `${kwhPer100Km.toFixed(1)} kWh/100 km`;
}

export const FUEL_UNIT_LABELS: Record<string, string> = {
  LITRE: "Litre",
  KWH: "kWh",
  GALLON: "Gallon",
  KG: "kg",
  CUBIC_METRE: "m³",
};
