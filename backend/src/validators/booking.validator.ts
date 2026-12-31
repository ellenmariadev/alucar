import { z } from "zod";
import { dateOnlySchema, paginationQuerySchema, uuidSchema } from "./common.validator.js";
import { calculateRentalDays, todayUtcDateOnly } from "../utils/dates.js";

export const bookingStatusSchema = z.enum([
  "PROCESSING",
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "EXPIRED",
  "CANCELLED",
  "REJECTED",
]);

export const pickupLocationSchema = z
  .string()
  .trim()
  .min(1, "Pickup location is required")
  .max(120, "Pickup location must be at most 120 characters");

export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must use HH:mm format");

export const MIN_BOOKING_DAYS = 1;
export const MAX_BOOKING_DAYS = 90;

export const createBookingSchema = z
  .object({
    vehicleId: uuidSchema,
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    pickupLocation: pickupLocationSchema,
    pickupTime: timeOfDaySchema,
    returnTime: timeOfDaySchema,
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
