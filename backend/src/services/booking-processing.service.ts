import { BookingStatus } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { logger } from "../utils/logger.js";
import { hasConflictingBooking } from "./vehicle-availability.service.js";

const REJECTED_BOOKING_REASON = "Vehicle is no longer available for the selected dates.";

export function scheduleBookingProcessing(bookingId: string): void {
  const timer = setTimeout(() => {
    void processBooking(bookingId).catch((error: unknown) => {
      logger.error("Booking processing failed", {
        bookingId,
        errorName: error instanceof Error ? error.name : typeof error,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    });
  }, env.BOOKING_PROCESSING_DELAY_MS);

  timer.unref();
}

export async function processBooking(bookingId: string, now: Date = new Date()): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${bookingId} FOR UPDATE`;

    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        vehicleId: true,
        startDate: true,
        endDate: true,
        status: true,
      },
    });

    if (!booking || booking.status !== BookingStatus.PROCESSING) {
      return false;
    }

    const hasConflict = await hasConflictingBooking(
      booking.vehicleId,
      booking.startDate,
      booking.endDate,
      { db: tx, now, excludeBookingId: booking.id },
    );

    if (hasConflict) {
      const rejected = await tx.booking.updateMany({
        where: { id: booking.id, status: BookingStatus.PROCESSING },
        data: { status: BookingStatus.REJECTED, statusReason: REJECTED_BOOKING_REASON },
      });
      if (rejected.count > 0) {
        logger.warn("Booking rejected during processing due to conflict", {
          bookingId: booking.id,
        });
      }
      return false;
    }

    const expiresAt = new Date(now.getTime() + env.BOOKING_PAYMENT_TIMEOUT_MS);
    const result = await tx.booking.updateMany({
      where: { id: booking.id, status: BookingStatus.PROCESSING },
      data: {
        status: BookingStatus.AWAITING_PAYMENT,
        expiresAt,
      },
    });

    return result.count === 1;
  });
}

export async function recoverStaleProcessingBookings(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - env.BOOKING_PROCESSING_DELAY_MS);
  const staleBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.PROCESSING,
      createdAt: { lte: cutoff },
    },
    select: { id: true },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  let recoveredCount = 0;
  for (const booking of staleBookings) {
    const processed = await processBooking(booking.id, now);
    if (processed) {
      recoveredCount += 1;
    }
  }

  return recoveredCount;
}
