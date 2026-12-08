import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { formatDateOnly } from "@/lib/dates";
import { getSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({ vehicles: [], expenses: [] });
  }
  const term = query.slice(0, 80);
  const settings = await getSettings();

  const [vehicles, expenses] = await Promise.all([
    prisma.vehicle.findMany({
      where: {
        OR: [
          { name: { contains: term } },
          { manufacturer: { contains: term } },
          { model: { contains: term } },
          { registrationNumber: { contains: term } },
        ],
      },
      select: {
        id: true,
        name: true,
        manufacturer: true,
        model: true,
        registrationNumber: true,
      },
      take: 5,
      orderBy: { name: "asc" },
    }),
    prisma.expense.findMany({
      where: {
        OR: [
          { description: { contains: term } },
          { vendor: { contains: term } },
          { notes: { contains: term } },
        ],
      },
      select: {
        id: true,
        amountMinor: true,
        currency: true,
        occurredOn: true,
        description: true,
        category: { select: { name: true } },
        vehicle: { select: { name: true } },
      },
      take: 5,
      orderBy: { occurredOn: "desc" },
    }),
  ]);

  return NextResponse.json({
    vehicles: vehicles.map((vehicle) => ({
      id: vehicle.id,
      name: vehicle.name,
      subtitle: [vehicle.manufacturer, vehicle.model, vehicle.registrationNumber]
        .filter(Boolean)
        .join(" \u00B7 "),
    })),
    expenses: expenses.map((expense) => ({
      id: expense.id,
      title:
        expense.description ||
        `${expense.category.name} \u2014 ${expense.vehicle.name}`,
      subtitle: `${expense.vehicle.name} \u00B7 ${formatDateOnly(expense.occurredOn, settings.dateFormat)}`,
      amountMinor: expense.amountMinor.toString(),
      currency: expense.currency,
    })),
  });
}
