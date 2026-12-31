import type { Request, Response } from "express";
import type { ValidatedRequest } from "../middlewares/validate.js";
import { getVehicleAvailability, listVehicles } from "../services/vehicle.service.js";
import type {
  VehicleAvailabilityParams,
  VehicleAvailabilityQuery,
  VehicleFiltersQuery,
} from "../validators/vehicle.validator.js";

export async function list(req: Request, res: Response): Promise<void> {
  const { query } = (req as ValidatedRequest<unknown, unknown, VehicleFiltersQuery>).validated;
  const result = await listVehicles(query as VehicleFiltersQuery);

  res.status(200).json({
    success: true,
    data: result.items,
    meta: result.meta,
  });
}

export async function checkAvailability(req: Request, res: Response): Promise<void> {
  const { params, query } = (
    req as ValidatedRequest<unknown, VehicleAvailabilityParams, VehicleAvailabilityQuery>
  ).validated;

  const result = await getVehicleAvailability(
    (params as VehicleAvailabilityParams).vehicleId,
    (query as VehicleAvailabilityQuery).startDate,
    (query as VehicleAvailabilityQuery).endDate,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
}
