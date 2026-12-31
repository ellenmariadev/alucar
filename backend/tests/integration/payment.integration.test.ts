import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { after, before, beforeEach, describe, it } from "node:test";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error("TEST_DATABASE_URL is required to run integration tests");
}

interface GatewayCall {
  method: string;
  path: string;
  body: Record<string, unknown>;
}

interface GatewayFailure {
  suffix: string;
  status: number;
  body: Record<string, unknown>;
}

const calls: GatewayCall[] = [];
let failure: GatewayFailure | null = null;
let approveDelayMs = 0;
let gatewayCounter = 0;

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

const gatewayServer = createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const method = req.method ?? "GET";
  const body = await readJsonBody(req);
  calls.push({ method, path, body });

  if (failure && path.endsWith(failure.suffix)) {
    sendJson(res, failure.status, failure.body);
    return;
  }

  if (method === "POST" && path === "/api/v1/payments") {
    gatewayCounter += 1;
    const id = `payments_integration_${gatewayCounter}`;
    sendJson(res, 201, {
      id,
      status: "pending",
      method: "pix",
      amount: body.amount,
      currency: "BRL",
      reference: body.reference,
      environment: "staging",
      simulated: true,
      pix_code: `SIMULATED_PIX_NOT_PAYABLE_${id}`,
    });
    return;
  }

  const actionMatch = /^\/api\/v1\/payments\/([^/]+)\/(approve|decline|cancel|refund)$/.exec(path);
  if (method === "POST" && actionMatch) {
    const [, gatewayPaymentId, action] = actionMatch;

    if (action === "approve" && approveDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, approveDelayMs));
    }

    const statusByAction: Record<string, string> = {
      approve: "approved",
      decline: "declined",
      cancel: "cancelled",
      refund: "refunded",
    };

    sendJson(res, 200, {
      id: gatewayPaymentId,
      status: statusByAction[action],
      method: "pix",
      reason: body.reason,
      environment: "staging",
      simulated: true,
    });
    return;
  }

  sendJson(res, 404, { error: "endpoint_not_found" });
});

await new Promise<void>((resolve) => {
  gatewayServer.listen(0, "127.0.0.1", resolve);
});

const address = gatewayServer.address();
if (!address || typeof address === "string") {
  throw new Error("Unable to start mock payment gateway");
}

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.JWT_SECRET = "integration-secret-with-at-least-32-characters";
process.env.PAYMENT_GATEWAY_URL = `http://127.0.0.1:${address.port}/api/v1`;
process.env.PAYMENT_GATEWAY_API_KEY = "integration-gateway-token";
process.env.PAYMENT_GATEWAY_TIMEOUT_MS = "2000";

const { prisma } = await import("../../src/config/prisma.js");
const { BookingStatus, PaymentStatus } = await import("../../src/generated/prisma/client.js");
const { approvePayment, cancelPayment, createPayment, declinePayment } =
  await import("../../src/services/payment.service.js");

async function resetDatabase(): Promise<void> {
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.user.deleteMany();
  await prisma.vehicle.deleteMany();
}

async function seedBooking() {
  const suffix = randomUUID();
  const user = await prisma.user.create({
    data: {
      name: "Integration User",
      email: `integration-${suffix}@example.com`,
      passwordHash: "not-used-in-payment-tests",
    },
  });
  const vehicle = await prisma.vehicle.create({
    data: {
      brand: "Toyota",
      model: "Corolla",
      year: 2024,
      dailyRate: "125.00",
      description: "Integration test vehicle",
      imageUrl: "https://example.com/vehicle.png",
      location: "São Paulo",
    },
  });
  const booking = await prisma.booking.create({
    data: {
      userId: user.id,
      vehicleId: vehicle.id,
      startDate: new Date(Date.UTC(2027, 0, 10)),
      endDate: new Date(Date.UTC(2027, 0, 12)),
      pickupLocation: vehicle.location,
      pickupTime: "10:00",
      returnTime: "10:00",
      totalAmount: "250.00",
      dailyRateSnapshot: "125.00",
      status: BookingStatus.AWAITING_PAYMENT,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  return { user, vehicle, booking };
}

function callsTo(suffix: string): GatewayCall[] {
  return calls.filter((call) => call.path.endsWith(suffix));
}

before(async () => {
  await prisma.$connect();
});

beforeEach(async () => {
  calls.length = 0;
  failure = null;
  approveDelayMs = 0;
  await resetDatabase();
});

after(async () => {
  await resetDatabase();
  await prisma.$disconnect();
  await new Promise<void>((resolve) => gatewayServer.close(() => resolve()));
});

describe("payment service integration", () => {
  it("creates a gateway payment and persists returned fields in PostgreSQL", async () => {
    const { user, booking } = await seedBooking();

    const result = await createPayment(
      user.id,
      { bookingId: booking.id, method: "PIX" },
      "integration-create-1",
    );

    assert.equal(result.created, true);
    assert.equal(result.payment.status, PaymentStatus.PENDING);
    assert.equal(result.payment.sandboxActionsEnabled, true);
    assert.match(result.payment.gatewayPaymentId ?? "", /^payments_integration_/);
    assert.match(result.payment.checkout?.pixCode ?? "", /^SIMULATED_PIX_NOT_PAYABLE_/);

    const stored = await prisma.payment.findUniqueOrThrow({
      where: { id: result.payment.id },
    });

    assert.equal(stored.gatewayPaymentId, result.payment.gatewayPaymentId);
    assert.equal(stored.pixCode, result.payment.checkout?.pixCode);
    assert.equal(stored.amount.toFixed(2), "250.00");
    assert.equal(callsTo("/payments").length, 1);
    assert.equal(callsTo("/payments")[0]?.body.reference, stored.id);
    assert.equal(callsTo("/payments")[0]?.body.status, "pending");
  });

  it("replays an idempotent payment creation without calling the gateway twice", async () => {
    const { user, booking } = await seedBooking();

    const first = await createPayment(
      user.id,
      { bookingId: booking.id, method: "PIX" },
      "integration-idempotent-1",
    );
    const second = await createPayment(
      user.id,
      { bookingId: booking.id, method: "PIX" },
      "integration-idempotent-1",
    );

    assert.equal(first.created, true);
    assert.equal(second.created, false);
    assert.equal(second.payment.id, first.payment.id);
    assert.equal(callsTo("/payments").length, 1);
  });

  it("approves through the gateway and confirms payment and booking atomically", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });

    const approved = await approvePayment(user.id, created.payment.id);

    assert.equal(approved.status, PaymentStatus.APPROVED);
    assert.ok(approved.confirmedAt);
    assert.equal(approved.sandboxActionsEnabled, false);
    assert.equal(callsTo("/approve").length, 1);
    assert.equal(
      callsTo("/approve")[0]?.path,
      `/api/v1/payments/${created.payment.gatewayPaymentId}/approve`,
    );

    const storedPayment = await prisma.payment.findUniqueOrThrow({
      where: { id: created.payment.id },
    });
    const storedBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
    });

    assert.equal(storedPayment.status, PaymentStatus.APPROVED);
    assert.equal(storedBooking.status, BookingStatus.CONFIRMED);
  });

  it("declines through the gateway, keeps booking payable and rejects later approval", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });

    const declined = await declinePayment(user.id, created.payment.id);

    assert.equal(declined.status, PaymentStatus.DECLINED);
    assert.equal(callsTo("/decline").length, 1);

    const storedBooking = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
    });
    assert.equal(storedBooking.status, BookingStatus.AWAITING_PAYMENT);

    await assert.rejects(
      () => approvePayment(user.id, created.payment.id),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        error.statusCode === 409,
    );
    assert.equal(callsTo("/approve").length, 0);
  });

  it("cancels through the gateway and makes repeated cancellation idempotent", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });

    const first = await cancelPayment(user.id, created.payment.id);
    const second = await cancelPayment(user.id, created.payment.id);

    assert.equal(first.status, PaymentStatus.CANCELLED);
    assert.equal(second.status, PaymentStatus.CANCELLED);
    assert.equal(callsTo("/cancel").length, 1);
  });

  it("keeps payment pending on gateway failure and allows a manual retry", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });
    failure = {
      suffix: "/approve",
      status: 503,
      body: { error: "sandbox_unavailable" },
    };

    await assert.rejects(
      () => approvePayment(user.id, created.payment.id),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "PAYMENT_GATEWAY_UNAVAILABLE",
    );

    const afterFailure = await prisma.payment.findUniqueOrThrow({
      where: { id: created.payment.id },
    });
    const bookingAfterFailure = await prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
    });

    assert.equal(afterFailure.status, PaymentStatus.PENDING);
    assert.equal(bookingAfterFailure.status, BookingStatus.AWAITING_PAYMENT);
    assert.equal((afterFailure.gatewayResponse as Record<string, unknown>).resultUnknown, true);

    failure = null;
    const approved = await approvePayment(user.id, created.payment.id);

    assert.equal(approved.status, PaymentStatus.APPROVED);
    assert.equal(approved.resultUnknown, false);
    assert.equal(callsTo("/approve").length, 2);
  });

  it("rejects missing payments and payments owned by another user", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });

    await assert.rejects(
      () => approvePayment(randomUUID(), created.payment.id),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        error.statusCode === 404,
    );
    await assert.rejects(
      () => approvePayment(user.id, randomUUID()),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        error.statusCode === 404,
    );
    assert.equal(callsTo("/approve").length, 0);
  });

  it("serializes concurrent approvals and calls the gateway only once", async () => {
    const { user, booking } = await seedBooking();
    const created = await createPayment(user.id, { bookingId: booking.id, method: "PIX" });
    approveDelayMs = 50;

    const results = await Promise.allSettled([
      approvePayment(user.id, created.payment.id),
      approvePayment(user.id, created.payment.id),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");

    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(callsTo("/approve").length, 1);

    const stored = await prisma.payment.findUniqueOrThrow({
      where: { id: created.payment.id },
    });
    assert.equal(stored.status, PaymentStatus.APPROVED);
  });

  it("blocks sandbox approval for payments whose gateway response is not staging", async () => {
    const { user, booking } = await seedBooking();
    const payment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        gatewayPaymentId: "payments_production_1",
        amount: "250.00",
        currency: "BRL",
        method: "PIX",
        status: PaymentStatus.PENDING,
        gatewayResponse: { environment: "production", simulated: false },
      },
    });

    await assert.rejects(
      () => approvePayment(user.id, payment.id),
      (error: unknown) =>
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        error.statusCode === 403,
    );
    assert.equal(callsTo("/approve").length, 0);
  });
});
