import { Router } from "express";
import { checkAvailability, list } from "../controllers/vehicle.controller.js";
import { validate } from "../middlewares/validate.js";
import {
  vehicleAvailabilityParamSchema,
  vehicleAvailabilityQuerySchema,
  vehicleFiltersQuerySchema,
} from "../validators/vehicle.validator.js";

export const vehicleRouter = Router();

vehicleRouter.get("/", validate({ query: vehicleFiltersQuerySchema }), list);
vehicleRouter.get(
  "/:vehicleId/availability",
  validate({ params: vehicleAvailabilityParamSchema, query: vehicleAvailabilityQuerySchema }),
  checkAvailability,
);
