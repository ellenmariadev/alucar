export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: string;
  description: string;
  imageUrl: string;
  location: string;
}

export interface VehiclePaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface VehicleList {
  data: Vehicle[];
  meta: VehiclePaginationMeta;
}

export interface VehicleListQuery {
  page: number;
  limit: number;
  search?: string;
  location?: string;
}

export interface VehicleAvailability {
  vehicleId: string;
  available: boolean;
  startDate: string;
  endDate: string;
  message?: string;
}
