import "server-only";
import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

export type LatestOdometerReading = {
  readingKm: number;
  date: Date;
} | null;

export async function getLatestOdometerReading(
  tx: Tx,
  vehicleId: string,
  ignoreExpenseId?: string,
): Promise<LatestOdometerReading> {
  const [expense, manual] = await Promise.all([
    tx.expense.findFirst({
      where: {
        vehicleId,
        odometerKm: { not: null },
        ...(ignoreExpenseId ? { id: { not: ignoreExpenseId } } : {}),
      },
      orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }],
      select: { odometerKm: true, occurredOn: true },
    }),
    tx.odometerEntry.findFirst({
      where: { vehicleId },
      orderBy: [{ recordedOn: "desc" }, { createdAt: "desc" }],
      select: { readingKm: true, recordedOn: true },
    }),
  ]);

  const candidates: NonNullable<LatestOdometerReading>[] = [];
  if (expense?.odometerKm != null) {
    candidates.push({ readingKm: expense.odometerKm, date: expense.occurredOn });
  }
  if (manual) {
    candidates.push({ readingKm: manual.readingKm, date: manual.recordedOn });
  }
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => b.date.getTime() - a.date.getTime())[0];
}

export async function assertOdometerReading(
  tx: Tx,
  vehicleId: string,
  readingKm: number,
  occurredOn: Date,
  options: { allowCorrection?: boolean; ignoreExpenseId?: string } = {},
): Promise<void> {
  if (!Number.isFinite(readingKm) || readingKm < 0) {
    throw new Error("Odometer reading must be zero or greater.");
  }
  if (options.allowCorrection) return;

  const latest = await getLatestOdometerReading(
    tx,
    vehicleId,
    options.ignoreExpenseId,
  );
  if (!latest) return;
  if (readingKm < latest.readingKm && occurredOn >= latest.date) {
    throw new Error(
      `Odometer reading is lower than the latest recorded reading (${Math.round(
        latest.readingKm,
      ).toLocaleString("en-US")} km). Record an odometer correction if this is intentional.`,
    );
  }
}

export async function recalculateVehicleOdometer(
  tx: Tx,
  vehicleId: string,
): Promise<void> {
  const [expenseAgg, manualAgg] = await Promise.all([
    tx.expense.aggregate({
      where: { vehicleId, odometerKm: { not: null } },
      _max: { odometerKm: true },
    }),
    tx.odometerEntry.aggregate({
      where: { vehicleId },
      _max: { readingKm: true },
    }),
  ]);
  const readings = [
    expenseAgg._max.odometerKm ?? 0,
    manualAgg._max.readingKm ?? 0,
  ];
  await tx.vehicle.update({
    where: { id: vehicleId },
    data: { currentOdometerKm: Math.max(...readings) },
  });
}
