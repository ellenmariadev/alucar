import type { BookingStatus, PaymentMethod, PaymentStatus } from "../generated/prisma/client.js";

export interface BookingVehicleSummary {
  id: string;
  brand: string;
  model: string;
  year: number;
  imageUrl: string;
  location: string;
}

export interface BookingVehicleDetails extends BookingVehicleSummary {
  dailyRate: string;
}

export interface BookingPaymentSummary {
  id: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  createdAt: string;
}

export interface BookingSummary {
  id: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
  pickupLocation: string | null;
  pickupTime: string | null;
  returnTime: string | null;
  totalDays: number;
  totalAmount: string;
  status: BookingStatus;
  statusReason: string | null;
  expiresAt: string | null;
  processingExpectedAt: string | null;
  createdAt: string;
  vehicle: BookingVehicleSummary;
}

export interface BookingDetails extends BookingSummary {
  updatedAt: string;
  dailyRate: string;
  vehicle: BookingVehicleDetails;
  payments: BookingPaymentSummary[];
}
