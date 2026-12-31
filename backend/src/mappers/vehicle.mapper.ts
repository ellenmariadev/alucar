import type { VehicleRecord } from "../repositories/vehicle.repository.js";
import type { PublicVehicle } from "../types/vehicle.js";

export function toPublicVehicle(vehicle: VehicleRecord): PublicVehicle {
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
