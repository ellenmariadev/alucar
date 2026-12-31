import { toPublicVehicle } from "../mappers/vehicle.mapper.js";
import { findManyVehicles, findPublicVehicleById } from "../repositories/vehicle.repository.js";
import type { VehicleListFilters } from "../repositories/vehicle.repository.js";
import type { PaginatedResult } from "../types/pagination.js";
import type { AvailabilityResult, PublicVehicle } from "../types/vehicle.js";
import { notFound } from "../utils/app-error.js";
import { buildPaginationMeta } from "../utils/pagination.js";
import { hasConflictingBooking } from "./vehicle-availability.service.js";

export async function listVehicles(
  filters: VehicleListFilters,
): Promise<PaginatedResult<PublicVehicle>> {
  const [vehicles, total] = await findManyVehicles(filters);

  return {
    items: vehicles.map(toPublicVehicle),
    meta: buildPaginationMeta(filters.page, filters.limit, total),
  };
}

export async function getVehicleById(vehicleId: string): Promise<PublicVehicle> {
  const vehicle = await findPublicVehicleById(vehicleId);
  if (!vehicle) {
    throw notFound("Vehicle not found");
  }

  return toPublicVehicle(vehicle);
}

export async function getVehicleAvailability(
  vehicleId: string,
  startDate: string,
  endDate: string,
): Promise<AvailabilityResult> {
  const vehicle = await findPublicVehicleById(vehicleId);
  if (!vehicle) {
    throw notFound("Vehicle not found");
  }

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  const unavailable = await hasConflictingBooking(vehicleId, start, end);

  return {
    vehicleId,
    available: !unavailable,
    startDate,
    endDate,
    ...(unavailable ? { message: "Vehicle is not available for the selected dates." } : {}),
  };
}
