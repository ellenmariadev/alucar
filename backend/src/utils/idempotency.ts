import { randomUUID } from "node:crypto";
import { badRequest } from "./app-error.js";

export const MAX_IDEMPOTENCY_KEY_LENGTH = 255;

export function resolvePaymentIdempotencyKey(headerValue: string | undefined): string {
  const trimmed = headerValue?.trim();
  if (trimmed) {
    if (trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
      throw badRequest(
        `Idempotency-Key header must be at most ${MAX_IDEMPOTENCY_KEY_LENGTH} characters`,
      );
    }
    return trimmed;
  }

  return randomUUID();
}
