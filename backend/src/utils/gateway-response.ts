import type { Prisma } from "../generated/prisma/client.js";
import type { PaymentGatewayError } from "../integrations/payments/gateway.errors.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isSimulatedGatewayResponse(response: Prisma.JsonValue | null): boolean {
  const indicatesSimulation = (value: unknown): boolean => {
    if (!isRecord(value)) {
      return false;
    }

    if (value.simulated === true) {
      return true;
    }

    return (
      typeof value.environment === "string" && value.environment.trim().toLowerCase() === "staging"
    );
  };

  if (indicatesSimulation(response)) {
    return true;
  }

  if (isRecord(response) && Array.isArray(response.history)) {
    return response.history.some((entry) => isRecord(entry) && indicatesSimulation(entry.response));
  }

  return false;
}

export function appendGatewayHistory(
  existing: Prisma.JsonValue | null,
  eventType: string,
  payload: Record<string, unknown>,
): Prisma.InputJsonObject {
  const current = isRecord(existing) ? existing : {};
  const history = Array.isArray(current.history) ? current.history : [];

  return {
    ...current,
    ...payload,
    history: [
      ...history,
      {
        type: eventType,
        at: new Date().toISOString(),
        response: payload,
      },
    ],
  } as Prisma.InputJsonObject;
}

export function appendGatewayError(
  existing: Prisma.JsonValue | null,
  eventType: string,
  error: PaymentGatewayError,
): Prisma.InputJsonObject {
  const current = isRecord(existing) ? existing : {};
  const history = Array.isArray(current.history) ? current.history : [];

  return {
    ...current,
    ...(error.unknownResult ? { resultUnknown: true } : {}),
    history: [
      ...history,
      {
        type: eventType,
        at: new Date().toISOString(),
        error: {
          kind: error.kind,
          gatewayStatus: error.gatewayStatus,
          gatewayCode: error.gatewayCode,
          unknownResult: error.unknownResult,
        },
      },
    ],
  } as Prisma.InputJsonObject;
}
