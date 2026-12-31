import { env } from "../../config/env.js";
import { logger } from "../../utils/logger.js";
import { PaymentGatewayError } from "./gateway.errors.js";
import { toGatewayPaymentResult } from "./gateway.mapper.js";
import type { GatewayCreatePaymentRequest, GatewayPaymentResult } from "./gateway.types.js";

function buildUrl(path: string): string {
  return `${env.PAYMENT_GATEWAY_URL.replace(/\/+$/, "")}${path}`;
}

function readGatewayCode(raw: unknown): string | undefined {
  if (typeof raw === "object" && raw !== null && "error" in raw) {
    const error = (raw as { error?: unknown }).error;
    if (typeof error === "string") {
      return error;
    }
  }
  return undefined;
}

function mapHttpError(status: number, raw: unknown): PaymentGatewayError {
  const gatewayCode = readGatewayCode(raw);

  if (status === 401 || status === 403) {
    return new PaymentGatewayError("authentication", "Payment gateway authentication failed", {
      gatewayStatus: status,
      gatewayCode,
    });
  }

  if (status === 429) {
    return new PaymentGatewayError("rate_limit", "Payment gateway rate limit exceeded", {
      gatewayStatus: status,
      gatewayCode,
    });
  }

  if (status === 503 || status >= 500) {
    return new PaymentGatewayError("unavailable", "Payment gateway is unavailable", {
      gatewayStatus: status,
      gatewayCode,
      unknownResult: true,
    });
  }

  if (status === 400 || status === 404 || status === 413 || status === 422) {
    return new PaymentGatewayError("validation", "Payment gateway rejected the request", {
      gatewayStatus: status,
      gatewayCode,
    });
  }

  return new PaymentGatewayError("request_failed", "Payment gateway request failed", {
    gatewayStatus: status,
    gatewayCode,
  });
}

function logGatewayFailure(operation: string, path: string, error: PaymentGatewayError): void {
  const context = {
    operation,
    path,
    errorKind: error.kind,
    gatewayStatus: error.gatewayStatus,
    gatewayCode: error.gatewayCode,
    unknownResult: error.unknownResult,
  };

  if (error.statusCode >= 500) {
    logger.error("Payment gateway request failed", context);
  } else {
    logger.warn("Payment gateway request rejected", context);
  }
}

async function requestPayment(
  operation: string,
  method: "GET" | "POST",
  path: string,
  body?: Record<string, unknown>,
): Promise<GatewayPaymentResult> {
  if (!env.PAYMENT_GATEWAY_API_KEY) {
    const configurationError = new PaymentGatewayError(
      "authentication",
      "Payment gateway authentication failed",
    );
    logGatewayFailure(operation, path, configurationError);
    throw configurationError;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.PAYMENT_GATEWAY_TIMEOUT_MS);

  try {
    const response = await fetch(buildUrl(path), {
      method,
      headers: {
        Authorization: `Bearer ${env.PAYMENT_GATEWAY_API_KEY}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await response.text();
    let raw: unknown = null;
    if (text) {
      try {
        raw = JSON.parse(text);
      } catch {
        raw = null;
      }
    }

    if (!response.ok) {
      throw mapHttpError(response.status, raw);
    }

    if (raw === null) {
      throw new PaymentGatewayError(
        "invalid_response",
        "Payment gateway returned an invalid response",
        { unknownResult: true },
      );
    }

    return toGatewayPaymentResult(raw);
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      logGatewayFailure(operation, path, error);
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      const timeoutError = new PaymentGatewayError("timeout", "Payment gateway request timed out", {
        unknownResult: true,
      });
      logGatewayFailure(operation, path, timeoutError);
      throw timeoutError;
    }

    const unavailableError = new PaymentGatewayError(
      "unavailable",
      "Payment gateway is unavailable",
      { unknownResult: true },
    );
    logGatewayFailure(operation, path, unavailableError);
    throw unavailableError;
  } finally {
    clearTimeout(timeout);
  }
}

export const paymentGatewayClient = {
  createPayment(input: GatewayCreatePaymentRequest): Promise<GatewayPaymentResult> {
    return requestPayment("createPayment", "POST", "/payments", {
      amount: input.amount,
      currency: input.currency,
      reference: input.reference,
      method: input.method,
    });
  },

  getPayment(gatewayPaymentId: string): Promise<GatewayPaymentResult> {
    return requestPayment("getPayment", "GET", `/payments/${encodeURIComponent(gatewayPaymentId)}`);
  },

  cancelPayment(gatewayPaymentId: string, reason?: string): Promise<GatewayPaymentResult> {
    return requestPayment(
      "cancelPayment",
      "POST",
      `/payments/${encodeURIComponent(gatewayPaymentId)}/cancel`,
      reason ? { reason } : {},
    );
  },

  refundPayment(gatewayPaymentId: string, reason?: string): Promise<GatewayPaymentResult> {
    return requestPayment(
      "refundPayment",
      "POST",
      `/payments/${encodeURIComponent(gatewayPaymentId)}/refund`,
      reason ? { reason } : {},
    );
  },

  confirmPayment(gatewayPaymentId: string): Promise<GatewayPaymentResult> {
    return requestPayment(
      "confirmPayment",
      "POST",
      `/payments/${encodeURIComponent(gatewayPaymentId)}/confirm`,
      {},
    );
  },

  declinePayment(gatewayPaymentId: string): Promise<GatewayPaymentResult> {
    return requestPayment(
      "declinePayment",
      "POST",
      `/payments/${encodeURIComponent(gatewayPaymentId)}/decline`,
      {},
    );
  },

  expirePayment(gatewayPaymentId: string): Promise<GatewayPaymentResult> {
    return requestPayment(
      "expirePayment",
      "POST",
      `/payments/${encodeURIComponent(gatewayPaymentId)}/expire`,
      {},
    );
  },
};
