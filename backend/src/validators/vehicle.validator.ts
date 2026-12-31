import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

const currentYear = new Date().getFullYear();

export const createVehicleSchema = z.object({
  identifier: z.string().trim().min(3, "Identifier must be at least 3 characters").max(32),
  brand: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(80),
  year: z.coerce
    .number()
    .int()
    .min(1900)
    .max(currentYear + 1),
  dailyRate: z.coerce.number().positive("Daily rate must be positive").max(1_000_000),
});

export const vehicleFiltersQuerySchema = paginationQuerySchema.extend({
  identifier: z.string().trim().min(1).max(32).optional(),
  brand: z.string().trim().min(1).max(60).optional(),
  model: z.string().trim().min(1).max(80).optional(),
  available: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

export const vehicleParamSchema = z.object({
  id: uuidSchema,
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type VehicleFiltersQuery = z.infer<typeof vehicleFiltersQuerySchema>;
