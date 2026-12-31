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

export const vehicleSortBySchema = z.enum(["price", "year"]);
export const vehicleSortOrderSchema = z.enum(["asc", "desc"]);

export const vehicleFiltersQuerySchema = paginationQuerySchema
  .extend({
    search: z.string().trim().min(1).max(120).optional(),
    brand: z.string().trim().min(1).max(60).optional(),
    model: z.string().trim().min(1).max(80).optional(),
    location: z.string().trim().min(1).max(120).optional(),
    year: z.coerce.number().int().min(1900).max(2100).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    sortBy: vehicleSortBySchema.optional(),
    order: vehicleSortOrderSchema.default("asc"),
  })
  .refine((data) => !data.minPrice || !data.maxPrice || data.maxPrice >= data.minPrice, {
    message: "Maximum price must be greater than or equal to minimum price",
    path: ["maxPrice"],
  });

function isValidDateOnly(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format")
  .refine(isValidDateOnly, "Invalid date");

export const vehicleAvailabilityQuerySchema = z
  .object({
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after start date",
    path: ["endDate"],
  });

export const vehicleParamSchema = z.object({
  id: uuidSchema,
});

export const vehicleAvailabilityParamSchema = z.object({
  vehicleId: uuidSchema,
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
export type VehicleFiltersQuery = z.infer<typeof vehicleFiltersQuerySchema>;
export type VehicleAvailabilityQuery = z.infer<typeof vehicleAvailabilityQuerySchema>;
export type VehicleAvailabilityParams = z.infer<typeof vehicleAvailabilityParamSchema>;
