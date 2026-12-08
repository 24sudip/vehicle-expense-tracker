import "server-only";
import { prisma } from "@/lib/db";

export type VehicleOption = {
  id: string;
  name: string;
  manufacturer: string;
  model: string;
  category: string;
  bodyStyle: string | null;
  fuelType: string;
  currentOdometerKm: number;
  odometerUnit: "KM" | "MI";
  isDemo: boolean;
};

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
  group: string;
  subcategories: Array<{ id: string; name: string; slug: string }>;
};

const VEHICLE_OPTION_SELECT = {
  id: true,
  name: true,
  manufacturer: true,
  model: true,
  category: true,
  bodyStyle: true,
  fuelType: true,
  currentOdometerKm: true,
  odometerUnit: true,
  isDemo: true,
} as const;

export async function getActiveVehicleOptions(): Promise<VehicleOption[]> {
  return prisma.vehicle.findMany({
    where: { isArchived: false },
    select: VEHICLE_OPTION_SELECT,
    orderBy: { createdAt: "asc" },
  });
}

export async function getVehicleOptionsIncludingArchived(): Promise<VehicleOption[]> {
  return prisma.vehicle.findMany({
    select: VEHICLE_OPTION_SELECT,
    orderBy: { createdAt: "asc" },
  });
}

export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const categories = await prisma.expenseCategory.findMany({
    where: { isArchived: false },
    select: {
      id: true,
      name: true,
      slug: true,
      group: true,
      subcategories: {
        where: { isArchived: false },
        select: { id: true, name: true, slug: true },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: { sortOrder: "asc" },
  });
  return categories;
}

export async function getComponentOptions() {
  return prisma.component.findMany({
    select: { id: true, name: true, slug: true },
    orderBy: { sortOrder: "asc" },
  });
}
