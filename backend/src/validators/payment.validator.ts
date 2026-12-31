import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

export const paymentMethodSchema = z.enum(["PIX"]);

export const paymentStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "DECLINED",
  "FAILED",
  "CANCELLED",
  "EXPIRED",
  "REFUNDED",
]);

export const createPaymentSchema = z.object({
  bookingId: uuidSchema,
  method: paymentMethodSchema,
});

export const paymentFiltersQuerySchema = paginationQuerySchema.extend({
  status: paymentStatusSchema.optional(),
  bookingId: uuidSchema.optional(),
  method: paymentMethodSchema.optional(),
});

export const paymentParamSchema = z.object({
  paymentId: uuidSchema,
});

export const simulatePaymentSchema = z.object({
  action: z.enum(["confirm", "decline", "expire"]),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type PaymentFiltersQuery = z.infer<typeof paymentFiltersQuerySchema>;
export type PaymentParams = z.infer<typeof paymentParamSchema>;
export type SimulatePaymentInput = z.infer<typeof simulatePaymentSchema>;
export type SimulatePaymentAction = SimulatePaymentInput["action"];
