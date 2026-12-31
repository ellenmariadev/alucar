import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";
process.env.PAYMENT_GATEWAY_URL = "https://gateway.example/api/v1";
process.env.PAYMENT_GATEWAY_API_KEY = "test-gateway-token";
process.env.PAYMENT_GATEWAY_TIMEOUT_MS = "1000";

const { PaymentGatewayError } = await import("../../src/integrations/payments/gateway.errors.js");
const { paymentGatewayClient } = await import("../../src/integrations/payments/gateway.client.js");

interface CapturedRequest {
  url: string;
  init: RequestInit | undefined;
}

function mockGatewayResponse(
  status: string,
  httpStatus = 200,
): {
  requests: CapturedRequest[];
} {
  const requests: CapturedRequest[] = [];
  mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    requests.push({
      url: input instanceof Request ? input.url : String(input),
      init,
    });

    return new Response(
      JSON.stringify({
        id: "payments_test123",
        status,
        method: "pix",
        amount: 199.9,
        currency: "BRL",
        environment: "staging",
        simulated: true,
        pix_code: "SIMULATED_PIX_NOT_PAYABLE_payments_test123",
        token: "must-not-be-persisted",
      }),
      {
        status: httpStatus,
        headers: { "Content-Type": "application/json" },
      },
    );
  });

  return { requests };
}

afterEach(() => {
  mock.restoreAll();
});

describe("payment gateway client", () => {
  it("creates a pending PIX payment with bearer auth and server-controlled status", async () => {
    const { requests } = mockGatewayResponse("pending", 201);

    const result = await paymentGatewayClient.createPayment({
      amount: 199.9,
      currency: "BRL",
      reference: "internal-payment-id",
      method: "pix",
    });

    assert.equal(requests.length, 1);
    assert.equal(requests[0]?.url, "https://gateway.example/api/v1/payments");
    assert.equal(requests[0]?.init?.method, "POST");
    assert.equal(
      (requests[0]?.init?.headers as Record<string, string>).Authorization,
      "Bearer test-gateway-token",
    );
    assert.deepEqual(JSON.parse(String(requests[0]?.init?.body)), {
      amount: 199.9,
      currency: "BRL",
      reference: "internal-payment-id",
      method: "pix",
      status: "pending",
    });
    assert.equal(result.internalStatus, "PENDING");
    assert.equal(result.gatewayPaymentId, "payments_test123");
    assert.equal(result.pixCode, "SIMULATED_PIX_NOT_PAYABLE_payments_test123");
  });

  it("calls approve, decline and cancel on the documented gateway endpoints", async () => {
    const requests: CapturedRequest[] = [];
    mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input);
      requests.push({ url, init });
      const action = url.split("/").at(-1);
      const status = action === "cancel" ? "cancelled" : `${action}d`;

      return new Response(
        JSON.stringify({
          id: "payments_test123",
          status,
          method: "pix",
          environment: "staging",
          simulated: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const approved = await paymentGatewayClient.approvePayment("payments_test123");
    const declined = await paymentGatewayClient.declinePayment("payments_test123");
    const cancelled = await paymentGatewayClient.cancelPayment("payments_test123");

    assert.deepEqual(
      requests.map((request) => request.url),
      [
        "https://gateway.example/api/v1/payments/payments_test123/approve",
        "https://gateway.example/api/v1/payments/payments_test123/decline",
        "https://gateway.example/api/v1/payments/payments_test123/cancel",
      ],
    );
    assert.equal(approved.internalStatus, "APPROVED");
    assert.equal(declined.internalStatus, "DECLINED");
    assert.equal(cancelled.internalStatus, "CANCELLED");
  });

  it("maps authentication, rate limit and unavailable responses without retrying", async () => {
    for (const [httpStatus, kind, expectedCode] of [
      [401, "authentication", "PAYMENT_GATEWAY_ERROR"],
      [429, "rate_limit", "PAYMENT_GATEWAY_ERROR"],
      [503, "unavailable", "PAYMENT_GATEWAY_UNAVAILABLE"],
    ] as const) {
      const fetchMock = mock.method(globalThis, "fetch", async () => {
        return new Response(JSON.stringify({ error: "gateway_error" }), {
          status: httpStatus,
          headers: { "Content-Type": "application/json" },
        });
      });

      await assert.rejects(
        () => paymentGatewayClient.approvePayment("payments_test123"),
        (error: unknown) =>
          error instanceof PaymentGatewayError &&
          error.kind === kind &&
          error.code === expectedCode &&
          (kind === "unavailable" ? error.unknownResult : true),
      );
      assert.equal(Number(fetchMock.mock.callCount()), 1);
      mock.restoreAll();
    }
  });

  it("maps aborted requests to a gateway timeout", async () => {
    mock.method(globalThis, "fetch", async () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      throw error;
    });

    await assert.rejects(
      () => paymentGatewayClient.declinePayment("payments_test123"),
      (error: unknown) =>
        error instanceof PaymentGatewayError &&
        error.kind === "timeout" &&
        error.code === "PAYMENT_GATEWAY_TIMEOUT" &&
        error.unknownResult === true,
    );
  });
});
