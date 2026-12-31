import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createBookingSchema } from "../../src/validators/booking.validator.js";
import { simulatePaymentSchema } from "../../src/validators/payment.validator.js";

const validBooking = {
  vehicleId: "10000000-0000-4000-8000-000000000001",
  startDate: "2027-01-10",
  endDate: "2027-01-15",
  pickupLocation: "  São Paulo  ",
  pickupTime: "09:30",
  returnTime: "18:00",
};

describe("booking and simulation validators", () => {
  it("trims pickup location and accepts valid HH:mm times", () => {
    const parsed = createBookingSchema.parse(validBooking);
    assert.equal(parsed.pickupLocation, "São Paulo");
    assert.equal(parsed.pickupTime, "09:30");
    assert.equal(parsed.returnTime, "18:00");
  });

  it("requires pickup location and valid HH:mm times", () => {
    const missingLocation = createBookingSchema.safeParse({ ...validBooking, pickupLocation: " " });
    assert.equal(missingLocation.success, false);

    const invalidPickupTime = createBookingSchema.safeParse({
      ...validBooking,
      pickupTime: "9:30",
    });
    assert.equal(invalidPickupTime.success, false);

    const invalidReturnTime = createBookingSchema.safeParse({
      ...validBooking,
      returnTime: "24:00",
    });
    assert.equal(invalidReturnTime.success, false);

    const longLocation = createBookingSchema.safeParse({
      ...validBooking,
      pickupLocation: "a".repeat(121),
    });
    assert.equal(longLocation.success, false);
  });

  it("accepts only supported simulation actions and rejects arbitrary statuses", () => {
    for (const action of ["confirm", "decline", "expire"]) {
      assert.equal(simulatePaymentSchema.safeParse({ action }).success, true);
    }

    assert.equal(simulatePaymentSchema.safeParse({ action: "approved" }).success, false);
    assert.equal(simulatePaymentSchema.safeParse({ status: "APPROVED" }).success, false);
  });
});
