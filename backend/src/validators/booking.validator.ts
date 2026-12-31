import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

export const bookingStatusSchema = z.enum([
  "PROCESSING",
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "EXPIRED",
  "CANCELLED",
]);

export const createBookingSchema = z
  .object({
    vehicleId: uuidSchema,
    startDate: z.coerce.date({ error: "Invalid start date" }),
    endDate: z.coerce.date({ error: "Invalid end date" }),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  })
  .refine((data) => data.startDate >= new Date(new Date().toDateString()), {
    message: "Start date cannot be in the past",
    path: ["startDate"],
  });

export const bookingFiltersQuerySchema = paginationQuerySchema
  .extend({
    status: bookingStatusSchema.optional(),
    vehicleId: uuidSchema.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
  })
  .refine((data) => !data.from || !data.to || data.to >= data.from, {
    message: "End filter date must be after start filter date",
    path: ["to"],
  });

export const bookingParamSchema = z.object({
  id: uuidSchema,
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type BookingFiltersQuery = z.infer<typeof bookingFiltersQuerySchema>;
