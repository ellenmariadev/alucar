import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PaymentGatewayError } from "../../src/integrations/payments/gateway.errors.js";
import { toGatewayPaymentResult } from "../../src/integrations/payments/gateway.mapper.js";

describe("gateway payment mapper", () => {
  it("maps confirmed gateway status to APPROVED", () => {
    const result = toGatewayPaymentResult({
      id: "payments_123",
      status: "confirmed",
      method: "pix",
      amount: 189.9,
      currency: "BRL",
      pix_code: "PIX_CODE",
      environment: "staging",
      simulated: true,
    });

    assert.equal(result.gatewayPaymentId, "payments_123");
    assert.equal(result.gatewayStatus, "confirmed");
    assert.equal(result.internalStatus, "APPROVED");
    assert.equal(result.pixCode, "PIX_CODE");
    assert.equal(result.environment, "staging");
    assert.equal(result.simulated, true);
  });

  it("maps expired gateway status to EXPIRED instead of FAILED", () => {
    const result = toGatewayPaymentResult({
      id: "payments_456",
      status: "expired",
      method: "pix",
    });

    assert.equal(result.gatewayStatus, "expired");
    assert.equal(result.internalStatus, "EXPIRED");
  });

  it("maps declined gateway status to DECLINED", () => {
    const result = toGatewayPaymentResult({
      id: "payments_789",
      status: "declined",
      method: "pix",
    });

    assert.equal(result.internalStatus, "DECLINED");
  });

  it("sanitizes sensitive gateway response fields", () => {
    const result = toGatewayPaymentResult({
      id: "payments_999",
      status: "pending",
      method: "pix",
      authorization: "Bearer secret",
      nested: { api_key: "secret", visible: true },
    });

    assert.equal("authorization" in result.rawResponse, false);
    assert.deepEqual(result.rawResponse.nested, { visible: true });
  });

  it("rejects unexpected gateway statuses", () => {
    assert.throws(
      () => toGatewayPaymentResult({ id: "payments_000", status: "unknown", method: "pix" }),
      PaymentGatewayError,
    );
  });
});
