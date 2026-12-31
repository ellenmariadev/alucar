import type { PaymentMethod, PaymentStatus } from "../../generated/prisma/client.js";
import { PaymentGatewayError } from "./gateway.errors.js";
import type { GatewayExternalStatus, GatewayPaymentResult } from "./gateway.types.js";

const SENSITIVE_KEY_PATTERN = /token|secret|authorization|password|api[-_]?key/i;

const gatewayStatusMap: Record<GatewayExternalStatus, PaymentStatus> = {
  pending: "PENDING",
  approved: "APPROVED",
  confirmed: "APPROVED",
  declined: "DECLINED",
  failed: "FAILED",
  cancelled: "CANCELLED",
  refunded: "REFUNDED",
  expired: "EXPIRED",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !SENSITIVE_KEY_PATTERN.test(key))
        .map(([key, nested]) => [key, sanitizeValue(nested)]),
    );
  }

  return value;
}

export function sanitizeGatewayResponse(raw: unknown): Record<string, unknown> {
  const sanitized = sanitizeValue(raw);
  if (!isRecord(sanitized)) {
    throw new PaymentGatewayError(
      "invalid_response",
      "Payment gateway returned an invalid response",
      { unknownResult: true },
    );
  }
  return sanitized;
}

function mapGatewayStatus(status: unknown): {
  gatewayStatus: GatewayExternalStatus;
  internalStatus: PaymentStatus;
} {
  if (typeof status !== "string" || !(status in gatewayStatusMap)) {
    throw new PaymentGatewayError(
      "invalid_response",
      "Payment gateway returned an unexpected payment status",
      { unknownResult: true },
    );
  }

  const gatewayStatus = status as GatewayExternalStatus;
  return {
    gatewayStatus,
    internalStatus: gatewayStatusMap[gatewayStatus],
  };
}

function mapGatewayMethod(method: unknown): PaymentMethod {
  if (method === undefined) {
    return "PIX";
  }

  if (typeof method === "string" && method.toLowerCase() === "pix") {
    return "PIX";
  }

  throw new PaymentGatewayError(
    "invalid_response",
    "Payment gateway returned an unsupported payment method",
    { unknownResult: true },
  );
}

export function toGatewayPaymentResult(raw: unknown): GatewayPaymentResult {
  if (!isRecord(raw)) {
    throw new PaymentGatewayError(
      "invalid_response",
      "Payment gateway returned an invalid response",
      { unknownResult: true },
    );
  }

  const rawResponse = sanitizeGatewayResponse(raw);
  const { gatewayStatus, internalStatus } = mapGatewayStatus(raw.status);
  const gatewayPaymentId =
    typeof raw.id === "string" && raw.id.trim().length > 0 ? raw.id.trim() : null;
  const pixCode = typeof raw.pix_code === "string" ? raw.pix_code : null;
  const environment = typeof raw.environment === "string" ? raw.environment : null;
  const simulated = raw.simulated === true;
  const amount =
    typeof raw.amount === "number"
      ? raw.amount.toFixed(2)
      : typeof raw.amount === "string"
        ? raw.amount
        : undefined;
  const currency = typeof raw.currency === "string" ? raw.currency : undefined;

  return {
    gatewayPaymentId,
    gatewayStatus,
    internalStatus,
    method: mapGatewayMethod(raw.method),
    amount,
    currency,
    environment,
    simulated,
    pixCode,
    rawResponse,
  };
}
