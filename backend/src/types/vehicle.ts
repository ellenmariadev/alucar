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

export interface AvailabilityResult {
  vehicleId: string;
  available: boolean;
  startDate: string;
  endDate: string;
  message?: string;
}
