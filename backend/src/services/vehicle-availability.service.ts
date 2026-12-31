import type { Prisma } from "../generated/prisma/client.js";
import { BookingStatus } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { conflict } from "../utils/app-error.js";

type AvailabilityDb = Pick<Prisma.TransactionClient, "booking">;

export const BLOCKING_BOOKING_STATUSES = [
  BookingStatus.PROCESSING,
  BookingStatus.AWAITING_PAYMENT,
  BookingStatus.CONFIRMED,
] as const;

export async function hasConflictingBooking(
  vehicleId: string,
  startDate: Date,
  endDate: Date,
  db: AvailabilityDb = prisma,
  now: Date = new Date(),
): Promise<boolean> {
  const conflictingBooking = await db.booking.findFirst({
    where: {
      vehicleId,
      startDate: { lt: endDate },
      endDate: { gt: startDate },
      OR: [
        { status: BookingStatus.CONFIRMED },
        {
          status: { in: [BookingStatus.PROCESSING, BookingStatus.AWAITING_PAYMENT] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      ],
    },
    select: { id: true },
  });

  return conflictingBooking !== null;
}

export async function assertVehicleAvailableForPeriod(
  vehicleId: string,
  startDate: Date,
  endDate: Date,
  db: AvailabilityDb = prisma,
  now: Date = new Date(),
): Promise<void> {
  const hasConflict = await hasConflictingBooking(vehicleId, startDate, endDate, db, now);
  if (hasConflict) {
    throw conflict("Vehicle is not available for the selected dates.");
  }
}
