import "server-only";
import { prisma } from "@/lib/db";
import { setPreferredDateFormat } from "@/lib/dates";

export type SettingsDTO = {
  id: number;
  ownerName: string | null;
  baseCurrency: string;
  dateFormat: string;
  distanceUnit: "KM" | "MI";
  fuelEconomyUnit: "KM_PER_LITRE" | "LITRES_PER_100KM";
  defaultDashboardRange:
    | "THIS_MONTH"
    | "LAST_MONTH"
    | "LAST_3_MONTHS"
    | "LAST_6_MONTHS"
    | "THIS_YEAR"
    | "LAST_YEAR"
    | "ALL_TIME";
  reminderLeadDays: number;
  reminderLeadKm: number;
  defaultVehicleId: string | null;
  demoSeededAt: string | null;
  lastBackupAt: string | null;
};

function toDTO(settings: Awaited<ReturnType<typeof prisma.appSettings.findUnique>>): SettingsDTO {
  if (!settings) throw new Error("Settings missing");
  return {
    id: settings.id,
    ownerName: settings.ownerName,
    baseCurrency: settings.baseCurrency,
    dateFormat: settings.dateFormat,
    distanceUnit: settings.distanceUnit,
    fuelEconomyUnit: settings.fuelEconomyUnit,
    defaultDashboardRange: settings.defaultDashboardRange,
    reminderLeadDays: settings.reminderLeadDays,
    reminderLeadKm: settings.reminderLeadKm,
    defaultVehicleId: settings.defaultVehicleId,
    demoSeededAt: settings.demoSeededAt?.toISOString() ?? null,
    lastBackupAt: settings.lastBackupAt?.toISOString() ?? null,
  };
}

export async function getSettings(): Promise<SettingsDTO> {
  let settings = await prisma.appSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    settings = await prisma.appSettings.create({ data: { id: 1 } });
  }
  setPreferredDateFormat(settings.dateFormat);
  return toDTO(settings);
}
