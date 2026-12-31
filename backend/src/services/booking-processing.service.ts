import { BookingStatus } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { logger } from "../utils/logger.js";
import { hasConflictingBooking } from "./vehicle-availability.service.js";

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
      await tx.booking.updateMany({
        where: { id: booking.id, status: BookingStatus.PROCESSING },
        data: { status: BookingStatus.CANCELLED },
      });
      logger.warn("Booking cancelled during processing due to conflict", {
        bookingId: booking.id,
      });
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
