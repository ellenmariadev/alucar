import type { PaymentMethod, PaymentStatus } from "../generated/prisma/client.js";

export interface PaymentCheckout {
  method: PaymentMethod;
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
  method: PaymentMethod;
  status: PaymentStatus;
  pixCode: string | null;
  confirmedAt: string | null;
  resultUnknown: boolean;
  sandboxActionsEnabled: boolean;
  message: string;
  checkout?: PaymentCheckout;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentCreateResult {
  payment: PaymentDetails;
  created: boolean;
}
