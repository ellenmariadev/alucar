export type BookingStatus =
  "PROCESSING" | "AWAITING_PAYMENT" | "CONFIRMED" | "EXPIRED" | "CANCELLED" | "REJECTED";

export type PaymentStatus =
  "PENDING" | "APPROVED" | "DECLINED" | "FAILED" | "CANCELLED" | "REFUNDED" | "EXPIRED";

export type PaymentAction = "approve" | "decline";

export interface CreateBookingInput {
  vehicleId: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  pickupTime: string;
  returnTime: string;
}

export interface BookingVehicleSummary {
  id: string;
  brand: string;
  model: string;
  year: number;
  imageUrl: string;
  location: string;
}

export interface BookingVehicle extends BookingVehicleSummary {
  dailyRate: string;
}

export interface BookingPayment {
  id: string;
  amount: string;
  method: "PIX";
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
  vehicle: BookingVehicle;
  payments: BookingPayment[];
}

export interface BookingListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BookingList {
  data: BookingSummary[];
  meta: BookingListMeta;
}

export interface BookingListQuery {
  page?: number;
  limit?: number;
  status?: BookingStatus;
}

export interface PaymentCheckout {
  method: "PIX";
  pixCode: string | null;
  simulated: boolean;
  environment: string | null;
  payable: boolean;
  warning: string | null;
}

export interface PaymentDetails {
  id: string;
  bookingId: string;
  gatewayPaymentId: string | null;
  amount: string;
  currency: string;
  method: "PIX";
  status: PaymentStatus;
  resultUnknown: boolean;
  sandboxActionsEnabled: boolean;
  message: string;
  checkout?: PaymentCheckout;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
