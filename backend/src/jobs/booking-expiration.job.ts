import { BookingStatus } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { logger } from "../utils/logger.js";

export async function expireOverdueBookings(now: Date = new Date()): Promise<number> {
  const result = await prisma.booking.updateMany({
    where: {
      status: BookingStatus.AWAITING_PAYMENT,
      expiresAt: { not: null, lte: now },
    },
    data: { status: BookingStatus.EXPIRED },
  });

  return result.count;
}

export function startBookingExpirationJob(): () => void {
  const run = (): void => {
    void expireOverdueBookings()
      .then((count) => {
        if (count > 0) {
          logger.info("Expired overdue bookings", { count });
        }
      })
      .catch((error: unknown) => {
        logger.error("Booking expiration job failed", {
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      });
  };

  run();
  const interval = setInterval(run, env.BOOKING_EXPIRATION_INTERVAL_MS);
  interval.unref();

  return () => clearInterval(interval);
}
