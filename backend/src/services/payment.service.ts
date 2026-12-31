import { BookingStatus, PaymentStatus, Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { PaymentGatewayError } from "../integrations/payments/gateway.errors.js";
import { paymentGatewayClient } from "../integrations/payments/gateway.client.js";
import type { GatewayPaymentResult } from "../integrations/payments/gateway.types.js";
import { toPaymentDetails } from "../mappers/payment.mapper.js";
import { findPaymentForUser, paymentSelect } from "../repositories/payment.repository.js";
import type { PaymentRecord } from "../repositories/payment.repository.js";
import type { PaymentCreateResult, PaymentDetails } from "../types/payment.js";
import { conflict, forbidden, notFound } from "../utils/app-error.js";
import {
  appendGatewayError,
  appendGatewayHistory,
  isSandboxGatewayResponse,
} from "../utils/gateway-response.js";
import { resolvePaymentIdempotencyKey } from "../utils/idempotency.js";
import type { CreatePaymentInput } from "../validators/payment.validator.js";
import { expireBookingAndPendingPayments } from "./booking-expiration.service.js";
import {
  assertBookingStatusTransition,
  assertPaymentStatusTransition,
} from "./status-transition.service.js";

type PaymentAction = "approve" | "decline" | "cancel";

const actionLabels: Record<PaymentAction, string> = {
  approve: "approved",
  decline: "declined",
  cancel: "cancelled",
};

const actionEventTypes: Record<PaymentAction, string> = {
  approve: "approval",
  decline: "decline",
  cancel: "cancellation",
};

function expectedStatusForAction(action: PaymentAction): PaymentStatus {
  switch (action) {
    case "approve":
      return PaymentStatus.APPROVED;
    case "decline":
      return PaymentStatus.DECLINED;
    case "cancel":
      return PaymentStatus.CANCELLED;
  }
}

async function recordGatewayError(
  paymentId: string,
  eventType: string,
  error: PaymentGatewayError,
  markFailed = false,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "payments" WHERE "id" = ${paymentId} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    const gatewayResponse = appendGatewayError(payment.gatewayResponse, eventType, error);

    if (!markFailed || error.unknownResult || payment.status !== PaymentStatus.PENDING) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { gatewayResponse },
      });
      return;
    }

    assertPaymentStatusTransition(PaymentStatus.PENDING, PaymentStatus.FAILED);
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        gatewayResponse,
      },
    });
  });
}

async function applyGatewayResultInTransaction(
  tx: Prisma.TransactionClient,
  payment: PaymentRecord,
  result: GatewayPaymentResult,
  eventType: string,
): Promise<PaymentRecord> {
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
        assertBookingStatusTransition(booking.status, BookingStatus.EXPIRED);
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

  const gatewayResponse = {
    ...appendGatewayHistory(payment.gatewayResponse, eventType, result.rawResponse),
    resultUnknown: false,
  };

  return tx.payment.update({
    where: { id: payment.id },
    data: {
      status: nextStatus,
      ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
      ...(result.pixCode !== null ? { pixCode: result.pixCode } : {}),
      ...(result.currency ? { currency: result.currency } : {}),
      ...(nextStatus === PaymentStatus.APPROVED ? { confirmedAt: payment.confirmedAt ?? now } : {}),
      gatewayResponse,
    },
    select: paymentSelect,
  });
}

async function applyGatewayResult(
  paymentId: string,
  result: GatewayPaymentResult,
  eventType: string,
): Promise<PaymentRecord> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "payments" WHERE "id" = ${paymentId} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: paymentSelect,
    });

    return applyGatewayResultInTransaction(tx, payment, result, eventType);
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

    const updatedPayment = await applyGatewayResult(
      preparation.payment.id,
      gatewayResult,
      "creation",
    );

    return {
      payment: toPaymentDetails(updatedPayment),
      created: true,
    };
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      await recordGatewayError(preparation.payment.id, "creation", error, true);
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

async function performPaymentAction(
  userId: string,
  paymentId: string,
  action: PaymentAction,
): Promise<PaymentDetails> {
  const expectedStatus = expectedStatusForAction(action);
  const eventType = actionEventTypes[action];

  let payment: PaymentRecord;

  try {
    payment = await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT p."id"
        FROM "payments" p
        JOIN "bookings" b ON b."id" = p."booking_id"
        WHERE p."id" = ${paymentId} AND b."user_id" = ${userId}
        FOR UPDATE OF p, b
      `;

      if (lockedRows.length === 0) {
        throw notFound("Payment not found");
      }

      const existing = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        select: paymentSelect,
      });

      if (action === "cancel" && existing.status === PaymentStatus.CANCELLED) {
        return existing;
      }

      if (existing.status !== PaymentStatus.PENDING) {
        throw conflict(`Only pending payments can be ${actionLabels[action]}`);
      }

      if (!existing.gatewayPaymentId) {
        throw conflict(`Payment cannot be ${actionLabels[action]} without a gateway identifier`);
      }

      if (action === "approve" || action === "decline") {
        if (!isSandboxGatewayResponse(existing.gatewayResponse)) {
          throw forbidden("Sandbox payment actions are only available for staging payments");
        }
      }

      if (action === "approve") {
        const booking = await tx.booking.findUnique({
          where: { id: existing.bookingId },
          select: { status: true, expiresAt: true },
        });

        if (!booking || booking.status !== BookingStatus.AWAITING_PAYMENT) {
          throw conflict("Booking is not awaiting payment");
        }

        if (booking.expiresAt && booking.expiresAt <= new Date()) {
          throw conflict("Booking payment deadline has expired");
        }
      }

      const result =
        action === "approve"
          ? await paymentGatewayClient.approvePayment(existing.gatewayPaymentId)
          : action === "decline"
            ? await paymentGatewayClient.declinePayment(existing.gatewayPaymentId)
            : await paymentGatewayClient.cancelPayment(existing.gatewayPaymentId);

      if (result.internalStatus !== expectedStatus) {
        throw new PaymentGatewayError(
          "invalid_response",
          `Payment gateway did not confirm the ${actionLabels[action]} result`,
          { unknownResult: true },
        );
      }

      return applyGatewayResultInTransaction(tx, existing, result, eventType);
    });
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      await recordGatewayError(paymentId, eventType, error);
    }
    throw error;
  }

  return toPaymentDetails(payment);
}

export function approvePayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  return performPaymentAction(userId, paymentId, "approve");
}

export function declinePayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  return performPaymentAction(userId, paymentId, "decline");
}

export function cancelPayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  return performPaymentAction(userId, paymentId, "cancel");
}

export async function refundPayment(userId: string, paymentId: string): Promise<PaymentDetails> {
  let payment: PaymentRecord;

  try {
    payment = await prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT p."id"
        FROM "payments" p
        JOIN "bookings" b ON b."id" = p."booking_id"
        WHERE p."id" = ${paymentId} AND b."user_id" = ${userId}
        FOR UPDATE OF p, b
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

      return applyGatewayResultInTransaction(tx, existing, result, "refund");
    });
  } catch (error) {
    if (error instanceof PaymentGatewayError) {
      await recordGatewayError(paymentId, "refund", error);
    }
    throw error;
  }

  return toPaymentDetails(payment);
}
