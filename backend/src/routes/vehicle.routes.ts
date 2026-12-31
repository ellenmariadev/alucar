import { Router } from "express";
import { checkAvailability, detail, list } from "../controllers/vehicle.controller.js";
import { validate } from "../middlewares/validate.js";
import {
  vehicleAvailabilityQuerySchema,
  vehicleFiltersQuerySchema,
  vehicleIdParamSchema,
} from "../validators/vehicle.validator.js";

export const vehicleRouter = Router();

vehicleRouter.get("/", validate({ query: vehicleFiltersQuerySchema }), list);
vehicleRouter.get(
  "/:vehicleId/availability",
  validate({ params: vehicleIdParamSchema, query: vehicleAvailabilityQuerySchema }),
  checkAvailability,
);
vehicleRouter.get("/:vehicleId", validate({ params: vehicleIdParamSchema }), detail);
