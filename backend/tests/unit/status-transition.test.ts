import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertBookingStatusTransition,
  assertPaymentStatusTransition,
  canTransitionBookingStatus,
  canTransitionPaymentStatus,
} from "../../src/services/status-transition.service.js";
import { AppError } from "../../src/utils/app-error.js";

describe("booking and payment status transitions", () => {
  it("allows processing bookings to become awaiting payment or rejected", () => {
    assert.equal(canTransitionBookingStatus("PROCESSING", "AWAITING_PAYMENT"), true);
    assert.equal(canTransitionBookingStatus("PROCESSING", "REJECTED"), true);
  });

  it("keeps rejected and expired bookings terminal", () => {
    assert.equal(canTransitionBookingStatus("REJECTED", "CANCELLED"), false);
    assert.equal(canTransitionBookingStatus("EXPIRED", "CONFIRMED"), false);
  });

  it("allows pending payments to expire and keeps expired payments terminal", () => {
    assert.equal(canTransitionPaymentStatus("PENDING", "EXPIRED"), true);
    assert.equal(canTransitionPaymentStatus("EXPIRED", "APPROVED"), false);
    assert.equal(canTransitionPaymentStatus("DECLINED", "APPROVED"), false);
  });

  it("rejects invalid transitions with an operational error", () => {
    assert.throws(
      () => assertBookingStatusTransition("REJECTED", "AWAITING_PAYMENT"),
      (error: unknown) =>
        error instanceof AppError &&
        error.code === "INVALID_STATUS_TRANSITION" &&
        error.statusCode === 400,
    );
    assert.throws(
      () => assertPaymentStatusTransition("EXPIRED", "PENDING"),
      (error: unknown) => error instanceof AppError && error.code === "INVALID_STATUS_TRANSITION",
    );
  });
});
