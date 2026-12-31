import type { Request } from "express";
import type { AuthenticatedUser } from "../types/auth.js";
import { forbidden, notFound, unauthorized } from "../utils/app-error.js";

export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw unauthorized("Authentication required");
  }
  return req.user;
}

export function assertResourceOwnership(
  ownerId: string,
  authenticatedUserId: string,
  resourceName = "resource",
): void {
  if (ownerId !== authenticatedUserId) {
    throw forbidden(`You do not have access to this ${resourceName}`);
  }
}

export function assertBookingOwnership(
  booking: { userId: string } | null | undefined,
  authenticatedUserId: string,
): asserts booking is { userId: string } {
  if (!booking) {
    throw notFound("Booking not found");
  }
  assertResourceOwnership(booking.userId, authenticatedUserId, "booking");
}

export function assertPaymentOwnership(
  payment: { booking: { userId: string } } | null | undefined,
  authenticatedUserId: string,
): asserts payment is { booking: { userId: string } } {
  if (!payment) {
    throw notFound("Payment not found");
  }
  assertResourceOwnership(payment.booking.userId, authenticatedUserId, "payment");
}

export function authorizeRoles(
  allowedRoles: readonly string[],
  userRoles: readonly string[],
): void {
  const isAllowed = allowedRoles.some((role) => userRoles.includes(role));
  if (!isAllowed) {
    throw forbidden("Insufficient permissions");
  }
}
