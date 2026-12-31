import { BookingStatus, PaymentStatus, Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { PaymentGatewayError } from "../integrations/payments/gateway.errors.js";
import { paymentGatewayClient } from "../integrations/payments/gateway.client.js";
import type { GatewayPaymentResult } from "../integrations/payments/gateway.types.js";
import { toPaymentDetails } from "../mappers/payment.mapper.js";
import { findPaymentForUser, paymentSelect } from "../repositories/payment.repository.js";
import type { PaymentRecord } from "../repositories/payment.repository.js";
import type { PaymentCreateResult, PaymentDetails } from "../types/payment.js";
import { badRequest, conflict, notFound } from "../utils/app-error.js";
import { appendGatewayError, appendGatewayHistory } from "../utils/gateway-response.js";
import type { CreatePaymentInput } from "../validators/payment.validator.js";
import {
  assertBookingStatusTransition,
  assertPaymentStatusTransition,
} from "./status-transition.service.js";

const MAX_IDEMPOTENCY_KEY_LENGTH = 255;

function resolveIdempotencyKey(
  headerValue: string | undefined,
  bookingId: string,
  method: string,
): string {
  const trimmed = headerValue?.trim();
  if (trimmed) {
    if (trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH) {
      throw badRequest(
        `Idempotency-Key header must be at most ${MAX_IDEMPOTENCY_KEY_LENGTH} characters`,
      );
    }
    return trimmed;
  }

  return `auto:${bookingId}:${method}`;
}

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

    if (nextStatus === PaymentStatus.APPROVED && payment.status !== PaymentStatus.APPROVED) {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${payment.bookingId} FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id: payment.bookingId },
        select: { id: true, status: true, expiresAt: true },
      });

      if (booking && booking.status === BookingStatus.AWAITING_PAYMENT) {
        if (!booking.expiresAt || booking.expiresAt > new Date()) {
          assertBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: BookingStatus.CONFIRMED },
          });
        } else {
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: BookingStatus.EXPIRED },
          });
        }
      }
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
  const idempotencyKey = resolveIdempotencyKey(idempotencyKeyHeader, input.bookingId, input.method);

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
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.EXPIRED },
        });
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
