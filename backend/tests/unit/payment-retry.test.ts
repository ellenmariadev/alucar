import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePaymentIdempotencyKey } from "../../src/utils/idempotency.js";
import { isSimulatedGatewayResponse } from "../../src/utils/gateway-response.js";

describe("payment idempotency key resolution", () => {
  it("generates a fresh key for each request without an Idempotency-Key header", () => {
    const first = resolvePaymentIdempotencyKey(undefined);
    const second = resolvePaymentIdempotencyKey(undefined);

    assert.notEqual(first, second);
    assert.match(first, /^[0-9a-f-]{36}$/i);
  });

  it("preserves and trims explicit keys for same-key replay", () => {
    assert.equal(resolvePaymentIdempotencyKey("  attempt-1  "), "attempt-1");
  });

  it("rejects keys longer than 255 characters", () => {
    assert.throws(
      () => resolvePaymentIdempotencyKey("x".repeat(256)),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "BAD_REQUEST",
    );
  });
});

describe("simulated gateway response detection", () => {
  it("accepts simulated flag or staging environment", () => {
    assert.equal(isSimulatedGatewayResponse({ simulated: true }), true);
    assert.equal(isSimulatedGatewayResponse({ environment: "staging" }), true);
    assert.equal(isSimulatedGatewayResponse({ environment: "STAGING" }), true);
  });

  it("rejects production responses and missing responses", () => {
    assert.equal(isSimulatedGatewayResponse({ environment: "production" }), false);
    assert.equal(isSimulatedGatewayResponse({ simulated: false }), false);
    assert.equal(isSimulatedGatewayResponse(null), false);
  });
});
