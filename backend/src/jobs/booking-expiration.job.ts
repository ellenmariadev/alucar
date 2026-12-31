import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { expireOverdueBookings } from "../services/booking-expiration.service.js";
import { recoverStaleProcessingBookings } from "../services/booking-processing.service.js";

export { expireOverdueBookings };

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

    void recoverStaleProcessingBookings()
      .then((count) => {
        if (count > 0) {
          logger.info("Recovered stale processing bookings", { count });
        }
      })
      .catch((error: unknown) => {
        logger.error("Booking processing recovery job failed", {
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      });
  };

  run();
  const interval = setInterval(run, env.BOOKING_EXPIRATION_INTERVAL_MS);
  interval.unref();

  return () => clearInterval(interval);
}
