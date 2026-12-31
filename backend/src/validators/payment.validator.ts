import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

export const paymentMethodSchema = z.enum(["pix", "credit_card", "debit_card", "boleto"]);

export const createPaymentSchema = z
  .object({
    bookingId: uuidSchema,
    method: paymentMethodSchema,
    amount: z.coerce.number().positive("Amount must be positive").max(1_000_000),
    currency: z.literal("BRL").default("BRL"),
    cardNumber: z.string().trim().min(13).max(19).optional(),
    cardHolderName: z.string().trim().min(2).max(120).optional(),
    cardExpiry: z
      .string()
      .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Expiry must use MM/YY format")
      .optional(),
    cardCvv: z
      .string()
      .regex(/^\d{3,4}$/, "CVV must have 3 or 4 digits")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.method !== "credit_card" && data.method !== "debit_card") {
      return;
    }

    const requiredCardFields = ["cardNumber", "cardHolderName", "cardExpiry", "cardCvv"] as const;
    for (const field of requiredCardFields) {
      if (!data[field]) {
        ctx.addIssue({
          code: "custom",
          message: `${field} is required for card payments`,
          path: [field],
        });
      }
    }
  });

export const paymentFiltersQuerySchema = paginationQuerySchema.extend({
  status: z.enum(["pending", "approved", "rejected", "refunded"]).optional(),
  bookingId: uuidSchema.optional(),
  method: paymentMethodSchema.optional(),
});

export const paymentParamSchema = z.object({
  id: uuidSchema,
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type PaymentFiltersQuery = z.infer<typeof paymentFiltersQuerySchema>;
