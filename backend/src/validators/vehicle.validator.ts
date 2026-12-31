import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.validator.js";

const currentYear = new Date().getFullYear();

export const createVehicleSchema = z.object({
  brand: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(80),
  year: z.coerce
    .number()
    .int()
    .min(1900, "Year must be at least 1900")
    .max(currentYear + 1, "Year cannot be in the future"),
  dailyRate: z.coerce.number().positive("Daily rate must be positive").max(1_000_000),
  description: z.string().trim().min(10).max(2000),
  imageUrl: z.url("Invalid image URL").max(2048),
  location: z.string().trim().min(2).max(120),
});

export const vehicleFiltersQuerySchema = paginationQuerySchema
  .extend({
    brand: z.string().trim().min(1).max(60).optional(),
    model: z.string().trim().min(1).max(80).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    location: z.string().trim().min(1).max(120).optional(),
    minDailyRate: z.coerce.number().positive().optional(),
    maxDailyRate: z.coerce.number().positive().optional(),
  })
  .refine(
    (data) => !data.minDailyRate || !data.maxDailyRate || data.maxDailyRate >= data.minDailyRate,
    {
      message: "Maximum daily rate must be greater than or equal to minimum daily rate",
      path: ["maxDailyRate"],
    },
  );

export const vehicleParamSchema = z.object({
  id: uuidSchema,
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type VehicleFiltersQuery = z.infer<typeof vehicleFiltersQuerySchema>;
