import { z } from "zod";
import { dateOnlySchema, paginationQuerySchema, uuidSchema } from "./common.validator.js";
import { calculateRentalDays, todayUtcDateOnly } from "../utils/dates.js";

export const bookingStatusSchema = z.enum([
  "PROCESSING",
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "EXPIRED",
  "CANCELLED",
]);

export const MIN_BOOKING_DAYS = 1;
export const MAX_BOOKING_DAYS = 90;

export const createBookingSchema = z
  .object({
    vehicleId: uuidSchema,
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
  })
  .superRefine((data, ctx) => {
    if (data.startDate < todayUtcDateOnly()) {
      ctx.addIssue({
        code: "custom",
        message: "Start date cannot be in the past",
        path: ["startDate"],
      });
    }

    if (data.endDate <= data.startDate) {
      ctx.addIssue({
        code: "custom",
        message: "End date must be after start date",
        path: ["endDate"],
      });
      return;
    }

    const totalDays = calculateRentalDays(data.startDate, data.endDate);
    if (totalDays < MIN_BOOKING_DAYS) {
      ctx.addIssue({
        code: "custom",
        message: `Booking must be at least ${MIN_BOOKING_DAYS} day long`,
        path: ["endDate"],
      });
    }

    if (totalDays > MAX_BOOKING_DAYS) {
      ctx.addIssue({
        code: "custom",
        message: `Booking cannot exceed ${MAX_BOOKING_DAYS} days`,
        path: ["endDate"],
      });
    }
  });

export const bookingFiltersQuerySchema = paginationQuerySchema
  .extend({
    status: bookingStatusSchema.optional(),
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
  })
  .refine((data) => !data.from || !data.to || data.to >= data.from, {
    message: "End filter date must be after start filter date",
    path: ["to"],
  });

export const bookingParamSchema = z.object({
  bookingId: uuidSchema,
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type BookingFiltersQuery = z.infer<typeof bookingFiltersQuerySchema>;
export type BookingParams = z.infer<typeof bookingParamSchema>;
