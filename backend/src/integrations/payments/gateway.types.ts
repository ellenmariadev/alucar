import type { PaymentMethod, PaymentStatus } from "../../generated/prisma/client.js";

export type GatewayExternalStatus =
  | "pending"
  | "approved"
  | "confirmed"
  | "declined"
  | "failed"
  | "cancelled"
  | "refunded"
  | "expired";

export type GatewaySimulationStatus = "pending" | "approved" | "declined" | "failed" | "expired";

export interface GatewayCreatePaymentRequest {
  amount: number;
  currency: "BRL";
  reference: string;
  method: "pix";
}

export interface GatewayPaymentResult {
  gatewayPaymentId: string | null;
  gatewayStatus: GatewayExternalStatus;
  internalStatus: PaymentStatus;
  method: PaymentMethod;
  amount?: string;
  currency?: string;
  environment: string | null;
  simulated: boolean;
  pixCode: string | null;
  rawResponse: Record<string, unknown>;
}
