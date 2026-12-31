import { BookingStatus, PaymentStatus, Prisma } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { PaymentGatewayError } from "../integrations/payments/gateway.errors.js";
import { paymentGatewayClient } from "../integrations/payments/gateway.client.js";
import type { GatewayPaymentResult } from "../integrations/payments/gateway.types.js";
import { toPaymentDetails } from "../mappers/payment.mapper.js";
import { findPaymentForUser, paymentSelect } from "../repositories/payment.repository.js";
import type { PaymentRecord } from "../repositories/payment.repository.js";
import type { PaymentCreateResult, PaymentDetails } from "../types/payment.js";
import { AppError, conflict, notFound } from "../utils/app-error.js";
import {
  appendGatewayError,
  appendGatewayHistory,
  isSimulatedGatewayResponse,
} from "../utils/gateway-response.js";
import { resolvePaymentIdempotencyKey } from "../utils/idempotency.js";
import type { CreatePaymentInput, SimulatePaymentAction } from "../validators/payment.validator.js";
import { expireBookingAndPendingPayments } from "./booking-expiration.service.js";
import {
  assertBookingStatusTransition,
  assertPaymentStatusTransition,
} from "./status-transition.service.js";

async function recordGatewayCreationError(
  paymentId: string,
  error: PaymentGatewayError,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "payments" WHERE "id" = ${paymentId} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    if (payment.status !== PaymentStatus.PENDING) {
      return;
    }

    const gatewayResponse = appendGatewayError(payment.gatewayResponse, "creation", error);

    if (!error.unknownResult) {
      assertPaymentStatusTransition(PaymentStatus.PENDING, PaymentStatus.FAILED);
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          gatewayResponse,
        },
      });
      return;
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { gatewayResponse },
    });
  });
}

async function applyGatewayResult(
  paymentId: string,
  result: GatewayPaymentResult,
): Promise<PaymentRecord> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "payments" WHERE "id" = ${paymentId} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    const nextStatus = result.internalStatus;
    if (nextStatus !== payment.status) {
      assertPaymentStatusTransition(payment.status, nextStatus);
    }

    const now = new Date();

    if (nextStatus === PaymentStatus.APPROVED && payment.status !== PaymentStatus.APPROVED) {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${payment.bookingId} FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id: payment.bookingId },
        select: { id: true, status: true, expiresAt: true },
      });

      if (booking && booking.status === BookingStatus.AWAITING_PAYMENT) {
        if (!booking.expiresAt || booking.expiresAt > now) {
          assertBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: BookingStatus.CONFIRMED },
          });
        } else {
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: BookingStatus.EXPIRED, statusReason: "Payment deadline expired." },
          });
        }
      }
    }

    if (nextStatus === PaymentStatus.EXPIRED && payment.status !== PaymentStatus.EXPIRED) {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${payment.bookingId} FOR UPDATE`;
      await tx.booking.updateMany({
        where: { id: payment.bookingId, status: BookingStatus.AWAITING_PAYMENT },
        data: { status: BookingStatus.EXPIRED, statusReason: "Payment expired." },
      });
    }

    const gatewayResponse = appendGatewayHistory(
      payment.gatewayResponse,
      "creation",
      result.rawResponse,
    );

    return tx.payment.update({
      where: { id: payment.id },
      data: {
        status: nextStatus,
        ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
        ...(result.pixCode !== null ? { pixCode: result.pixCode } : {}),
        ...(result.currency ? { currency: result.currency } : {}),
        ...(nextStatus === PaymentStatus.APPROVED
          ? { confirmedAt: payment.confirmedAt ?? now }
          : {}),
        gatewayResponse,
      },
      select: paymentSelect,
    });
  });
}

export async function createPayment(
  userId: string,
  input: CreatePaymentInput,
  idempotencyKeyHeader?: string,
): Promise<PaymentCreateResult> {
  const idempotencyKey = resolvePaymentIdempotencyKey(idempotencyKeyHeader);

  type Preparation =
    | { status: "expired" }
    | { status: "existing"; payment: PaymentRecord }
    | { status: "created"; payment: PaymentRecord; totalAmount: Prisma.Decimal };

  let preparation: Preparation;

  try {
    preparation = await prisma.$transaction(async (tx): Promise<Preparation> => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.bookingId}, 0))::text AS lock`;

      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        select: {
          id: true,
          userId: true,
          status: true,
          expiresAt: true,
          totalAmount: true,
        },
      });

      if (!booking || booking.userId !== userId) {
        throw notFound("Booking not found");
      }

      const existingByKey = await tx.payment.findUnique({
        where: { idempotencyKey },
        select: paymentSelect,
      });

      if (existingByKey) {
        if (existingByKey.bookingId !== booking.id) {
          throw conflict("Idempotency key is already used by another booking");
        }
        return { status: "existing", payment: existingByKey };
      }

      const now = new Date();
      if (
        booking.status === BookingStatus.AWAITING_PAYMENT &&
        booking.expiresAt &&
        booking.expiresAt <= now
      ) {
        await expireBookingAndPendingPayments(tx, booking.id);
        return { status: "expired" };
      }

      if (booking.status !== BookingStatus.AWAITING_PAYMENT) {
        throw conflict("Booking is not awaiting payment");
      }

      const pendingPayment = await tx.payment.findFirst({
        where: { bookingId: booking.id, status: PaymentStatus.PENDING },
        orderBy: { createdAt: "desc" },
        select: paymentSelect,
      });

      if (pendingPayment) {
        return { status: "existing", payment: pendingPayment };
      }

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          idempotencyKey,
          amount: booking.totalAmount,
          currency: "BRL",
          method: input.method,
          status: PaymentStatus.PENDING,
        },
        select: paymentSelect,
      });

      return { status: "created", payment, totalAmount: booking.totalAmount };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Payment request conflicts with an existing payment");
    }
    throw error;
  }

  if (preparation.status === "expired") {
    throw conflict("Booking has expired and cannot receive new payments");
  }

  if (preparation.status === "existing") {
    return {
      payment: toPaymentDetails(preparation.payment),
      created: false,
    };
  }

  try {
    const gatewayResult = await paymentGatewayClient.createPayment({
      amount: Number(preparation.totalAmount.toString()),
      currency: "BRL",
      reference: preparation.payment.id,
      method: "pix",
    });

    const updatedPayment = await applyGatewayResult(preparation.payment.id, gatewayResult);

    return {
      payment: toPaymentDetails(updatedPayment),
      created: true,
    };
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      await recordGatewayCreationError(preparation.payment.id, error);
      throw error;
    }
    throw error;
  }
}

export async function getPaymentDetails(
  userId: string,
  paymentId: string,
): Promise<PaymentDetails> {
  const payment = await findPaymentForUser(userId, paymentId);
  if (!payment) {
    throw notFound("Payment not found");
  }

  return toPaymentDetails(payment);
}

export async function cancelPayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  const payment = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT p."id"
      FROM "payments" p
      JOIN "bookings" b ON b."id" = p."booking_id"
      WHERE p."id" = ${paymentId} AND b."user_id" = ${userId}
      FOR UPDATE OF p
    `;

    if (lockedRows.length === 0) {
      throw notFound("Payment not found");
    }

    const existing = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    if (existing.status === PaymentStatus.CANCELLED) {
      return existing;
    }

    if (existing.status === PaymentStatus.APPROVED) {
      throw conflict("Approved payments must be refunded instead of cancelled");
    }

    assertPaymentStatusTransition(existing.status, PaymentStatus.CANCELLED);

    if (!existing.gatewayPaymentId) {
      throw conflict("Payment cannot be cancelled without a gateway identifier");
    }

    const result = await paymentGatewayClient.cancelPayment(existing.gatewayPaymentId);
    if (result.internalStatus !== PaymentStatus.CANCELLED) {
      throw new PaymentGatewayError(
        "invalid_response",
        "Payment gateway did not confirm the cancellation",
        { unknownResult: true },
      );
    }

    const gatewayResponse = appendGatewayHistory(
      existing.gatewayResponse,
      "cancellation",
      result.rawResponse,
    );

    return tx.payment.update({
      where: { id: existing.id },
      data: {
        status: PaymentStatus.CANCELLED,
        ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
        gatewayResponse,
      },
      select: paymentSelect,
    });
  });

  return toPaymentDetails(payment);
}

export async function simulatePayment(
  userId: string,
  paymentId: string,
  action: SimulatePaymentAction,
): Promise<PaymentDetails> {
  if (!env.PAYMENT_SIMULATION_ENABLED) {
    throw new AppError(
      403,
      "PAYMENT_SIMULATION_DISABLED",
      "Payment simulation is disabled in this environment",
    );
  }

  const expectedStatus: PaymentStatus =
    action === "confirm"
      ? PaymentStatus.APPROVED
      : action === "decline"
        ? PaymentStatus.DECLINED
        : PaymentStatus.EXPIRED;

  const payment = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT p."id"
      FROM "payments" p
      JOIN "bookings" b ON b."id" = p."booking_id"
      WHERE p."id" = ${paymentId} AND b."user_id" = ${userId}
      FOR UPDATE OF p
    `;

    if (lockedRows.length === 0) {
      throw notFound("Payment not found");
    }

    const existing = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    if (existing.status !== PaymentStatus.PENDING) {
      throw conflict("Only pending payments can be simulated");
    }

    if (!existing.gatewayPaymentId) {
      throw conflict("Payment cannot be simulated without a gateway identifier");
    }

    if (!isSimulatedGatewayResponse(existing.gatewayResponse)) {
      throw conflict(
        "Payment cannot be simulated because the gateway response is not from a simulated staging environment",
      );
    }

    const result =
      action === "confirm"
        ? await paymentGatewayClient.confirmPayment(existing.gatewayPaymentId)
        : action === "decline"
          ? await paymentGatewayClient.declinePayment(existing.gatewayPaymentId)
          : await paymentGatewayClient.expirePayment(existing.gatewayPaymentId);

    if (result.internalStatus !== expectedStatus) {
      throw new PaymentGatewayError(
        "invalid_response",
        `Payment gateway did not confirm the simulated ${action} result`,
        { unknownResult: true },
      );
    }

    const now = new Date();

    if (action === "confirm") {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${existing.bookingId} FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id: existing.bookingId },
        select: { id: true, status: true },
      });

      if (!booking) {
        throw notFound("Booking not found");
      }

      if (booking.status !== BookingStatus.AWAITING_PAYMENT) {
        throw conflict("Booking is not awaiting payment");
      }

      assertBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CONFIRMED },
      });
    } else if (action === "expire") {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${existing.bookingId} FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id: existing.bookingId },
        select: { id: true, status: true },
      });

      if (!booking) {
        throw notFound("Booking not found");
      }

      if (booking.status === BookingStatus.AWAITING_PAYMENT) {
        assertBookingStatusTransition(booking.status, BookingStatus.EXPIRED);
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.EXPIRED, statusReason: "Payment expired." },
        });
      } else if (booking.status !== BookingStatus.EXPIRED) {
        throw conflict("Booking cannot be expired from its current status");
      }
    }

    const gatewayResponse = appendGatewayHistory(
      existing.gatewayResponse,
      `simulation_${action}`,
      result.rawResponse,
    );

    return tx.payment.update({
      where: { id: existing.id },
      data: {
        status: expectedStatus,
        ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
        ...(result.pixCode !== null ? { pixCode: result.pixCode } : {}),
        ...(result.currency ? { currency: result.currency } : {}),
        ...(action === "confirm" ? { confirmedAt: existing.confirmedAt ?? now } : {}),
        gatewayResponse,
      },
      select: paymentSelect,
    });
  });

  return toPaymentDetails(payment);
}

export async function refundPayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  const payment = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT p."id"
      FROM "payments" p
      JOIN "bookings" b ON b."id" = p."booking_id"
      WHERE p."id" = ${paymentId} AND b."user_id" = ${userId}
      FOR UPDATE OF p
    `;

    if (lockedRows.length === 0) {
      throw notFound("Payment not found");
    }

    const existing = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    if (existing.status === PaymentStatus.REFUNDED) {
      return existing;
    }

    if (existing.status !== PaymentStatus.APPROVED) {
      throw conflict("Only approved payments can be refunded");
    }

    assertPaymentStatusTransition(existing.status, PaymentStatus.REFUNDED);

    if (!existing.gatewayPaymentId) {
      throw conflict("Payment cannot be refunded without a gateway identifier");
    }

    const result = await paymentGatewayClient.refundPayment(existing.gatewayPaymentId);
    if (result.internalStatus !== PaymentStatus.REFUNDED) {
      throw new PaymentGatewayError(
        "invalid_response",
        "Payment gateway did not confirm the refund",
        { unknownResult: true },
      );
    }

    const gatewayResponse = appendGatewayHistory(
      existing.gatewayResponse,
      "refund",
      result.rawResponse,
    );

    return tx.payment.update({
      where: { id: existing.id },
      data: {
        status: PaymentStatus.REFUNDED,
        ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
        gatewayResponse,
      },
      select: paymentSelect,
    });
  });

  return toPaymentDetails(payment);
}
