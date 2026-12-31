import type { BookingStatus, PaymentStatus } from "../generated/prisma/client.js";
import { AppError } from "../utils/app-error.js";

const bookingStatusTransitions: Record<BookingStatus, readonly BookingStatus[]> = {
  PROCESSING: ["AWAITING_PAYMENT", "EXPIRED", "CANCELLED", "REJECTED"],
  AWAITING_PAYMENT: ["CONFIRMED", "EXPIRED", "CANCELLED"],
  CONFIRMED: ["CANCELLED"],
  EXPIRED: [],
  CANCELLED: [],
  REJECTED: [],
};

const paymentStatusTransitions: Record<PaymentStatus, readonly PaymentStatus[]> = {
  PENDING: ["APPROVED", "DECLINED", "FAILED", "CANCELLED", "EXPIRED"],
  APPROVED: ["REFUNDED"],
  DECLINED: [],
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
  REFUNDED: [],
};

export function canTransitionBookingStatus(current: BookingStatus, next: BookingStatus): boolean {
  return bookingStatusTransitions[current].includes(next);
}

export function assertBookingStatusTransition(current: BookingStatus, next: BookingStatus): void {
  if (!canTransitionBookingStatus(current, next)) {
    throw new AppError(
      400,
      "INVALID_STATUS_TRANSITION",
      `Cannot transition booking status from ${current} to ${next}`,
    );
  }
}

export function canTransitionPaymentStatus(current: PaymentStatus, next: PaymentStatus): boolean {
  return paymentStatusTransitions[current].includes(next);
}

export function assertPaymentStatusTransition(current: PaymentStatus, next: PaymentStatus): void {
  if (!canTransitionPaymentStatus(current, next)) {
    throw new AppError(
      400,
      "INVALID_STATUS_TRANSITION",
      `Cannot transition payment status from ${current} to ${next}`,
    );
  }
}
