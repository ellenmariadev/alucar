import { findManyVehicles, findPublicVehicleById } from "../repositories/vehicle.repository.js";
import type { VehicleListFilters } from "../repositories/vehicle.repository.js";
import { notFound } from "../utils/app-error.js";
import { hasConflictingBooking } from "./vehicle-availability.service.js";

export interface PublicVehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: string;
  description: string;
  imageUrl: string;
  location: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AvailabilityResult {
  vehicleId: string;
  available: boolean;
  startDate: string;
  endDate: string;
  message?: string;
}

function serializeVehicle(vehicle: {
  id: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: { toString(): string };
  description: string;
  imageUrl: string;
  location: string;
}): PublicVehicle {
  return {
    id: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    dailyRate: vehicle.dailyRate.toString(),
    description: vehicle.description,
    imageUrl: vehicle.imageUrl,
    location: vehicle.location,
  };
}

export async function listVehicles(
  filters: VehicleListFilters,
): Promise<{ items: PublicVehicle[]; meta: PaginationMeta }> {
  const [vehicles, total] = await findManyVehicles(filters);

  return {
    items: vehicles.map(serializeVehicle),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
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
