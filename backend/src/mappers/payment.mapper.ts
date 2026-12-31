import type { PaymentRecord } from "../repositories/payment.repository.js";
import type { PaymentCheckout, PaymentDetails } from "../types/payment.js";
import { isSandboxGatewayResponse } from "../utils/gateway-response.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function statusMessage(status: PaymentRecord["status"], resultUnknown: boolean): string {
  if (status === "PENDING" && resultUnknown) {
    return "Payment result is unknown. Reconcile before trying another payment.";
  }

  switch (status) {
    case "PENDING":
      return "Payment is pending.";
    case "APPROVED":
      return "Payment approved.";
    case "DECLINED":
      return "Payment declined. You can try again while the booking is awaiting payment.";
    case "FAILED":
      return "Payment failed during processing.";
    case "CANCELLED":
      return "Payment cancelled.";
    case "EXPIRED":
      return "Payment expired.";
    case "REFUNDED":
      return "Payment refunded.";
  }
}

function buildCheckout(record: PaymentRecord): PaymentCheckout | undefined {
  if (record.method !== "PIX") {
    return undefined;
  }

  const response = isRecord(record.gatewayResponse) ? record.gatewayResponse : {};
  const pixCode =
    record.pixCode ?? (typeof response.pix_code === "string" ? response.pix_code : null);
  const environment = typeof response.environment === "string" ? response.environment : null;
  const simulated = response.simulated === true || environment === "staging";

  if (!simulated && !pixCode) {
    return undefined;
  }

  return {
    method: "PIX",
    pixCode,
    simulated,
    environment,
    payable: !simulated && pixCode !== null,
    warning: simulated ? "Sandbox Pix code is for demonstration only and cannot be paid." : null,
  };
}

export function toPaymentDetails(record: PaymentRecord): PaymentDetails {
  const response = isRecord(record.gatewayResponse) ? record.gatewayResponse : null;
  const resultUnknown = response?.resultUnknown === true;
  const checkout = buildCheckout(record);
  const sandboxActionsEnabled =
    record.status === "PENDING" &&
    Boolean(record.gatewayPaymentId) &&
    isSandboxGatewayResponse(record.gatewayResponse);

  return {
    id: record.id,
    bookingId: record.bookingId,
    gatewayPaymentId: record.gatewayPaymentId,
    amount: record.amount.toFixed(2),
    currency: record.currency,
    method: record.method,
    status: record.status,
    pixCode: record.pixCode,
    confirmedAt: record.confirmedAt ? record.confirmedAt.toISOString() : null,
    resultUnknown,
    sandboxActionsEnabled,
    message: statusMessage(record.status, resultUnknown),
    ...(checkout ? { checkout } : {}),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
