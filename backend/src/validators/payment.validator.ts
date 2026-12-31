import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

export const paymentMethodSchema = z.enum(["PIX"]);

export const paymentStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "DECLINED",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
]);

export const createPaymentSchema = z.object({
  bookingId: uuidSchema,
  method: paymentMethodSchema,
  amount: z.coerce.number().positive("Amount must be positive").max(1_000_000),
});

export const paymentFiltersQuerySchema = paginationQuerySchema.extend({
  status: paymentStatusSchema.optional(),
  bookingId: uuidSchema.optional(),
  method: paymentMethodSchema.optional(),
});

export const paymentParamSchema = z.object({
  id: uuidSchema,
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type PaymentFiltersQuery = z.infer<typeof paymentFiltersQuerySchema>;
