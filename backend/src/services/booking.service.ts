import { BookingStatus, PaymentStatus, Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { paymentGatewayClient } from "../integrations/payments/gateway.client.js";
import { PaymentGatewayError } from "../integrations/payments/gateway.errors.js";
import { toBookingDetail, toBookingSummary } from "../mappers/booking.mapper.js";
import {
  bookingDetailSelect,
  findBookingsForUser,
  findBookingDetailForUser,
} from "../repositories/booking.repository.js";
import type { BookingDetailRecord } from "../repositories/booking.repository.js";
import type { BookingDetails, BookingSummary } from "../types/booking.js";
import type { PaginatedResult } from "../types/pagination.js";
import { badRequest, conflict, notFound } from "../utils/app-error.js";
import { calculateRentalDays, parseDateOnlyToUtc } from "../utils/dates.js";
import { appendGatewayHistory } from "../utils/gateway-response.js";
import { buildPaginationMeta } from "../utils/pagination.js";
import type { BookingFiltersQuery, CreateBookingInput } from "../validators/booking.validator.js";
import { expireBookingAndPendingPayments } from "./booking-expiration.service.js";
import { scheduleBookingProcessing } from "./booking-processing.service.js";
import {
  assertBookingStatusTransition,
  assertPaymentStatusTransition,
} from "./status-transition.service.js";
import { hasConflictingBooking } from "./vehicle-availability.service.js";

export async function createBooking(
  userId: string,
  input: CreateBookingInput,
): Promise<BookingDetails> {
  const startDate = parseDateOnlyToUtc(input.startDate);
  const endDate = parseDateOnlyToUtc(input.endDate);
  const totalDays = calculateRentalDays(input.startDate, input.endDate);

  let booking: BookingDetailRecord;

  try {
    booking = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.vehicleId}, 0))::text AS lock`;

      const vehicle = await tx.vehicle.findUnique({
        where: { id: input.vehicleId },
        select: { id: true, dailyRate: true, location: true },
      });

      if (!vehicle) {
        throw notFound("Vehicle not found");
      }

      if (vehicle.location.trim().toLowerCase() !== input.pickupLocation.trim().toLowerCase()) {
        throw badRequest("Pickup location must match the selected vehicle location");
      }

      const now = new Date();
      const overdueBookings = await tx.booking.findMany({
        where: {
          vehicleId: input.vehicleId,
          status: BookingStatus.AWAITING_PAYMENT,
          expiresAt: { not: null, lte: now },
        },
        select: { id: true },
      });
      for (const overdueBooking of overdueBookings) {
        await expireBookingAndPendingPayments(tx, overdueBooking.id);
      }

      const hasConflict = await hasConflictingBooking(input.vehicleId, startDate, endDate, {
        db: tx,
        now,
      });

      if (hasConflict) {
        throw conflict("Vehicle is not available for the selected dates.");
      }

      const totalAmount = vehicle.dailyRate.mul(totalDays).toFixed(2);

      return tx.booking.create({
        data: {
          userId,
          vehicleId: input.vehicleId,
          startDate,
          endDate,
          pickupLocation: input.pickupLocation.trim(),
          pickupTime: input.pickupTime,
          returnTime: input.returnTime,
          totalAmount,
          dailyRateSnapshot: vehicle.dailyRate,
          status: BookingStatus.PROCESSING,
        },
        select: bookingDetailSelect,
      });
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2004" || error.message.includes("bookings_vehicle_period_exclusion"))
    ) {
      throw conflict("Vehicle is not available for the selected dates.");
    }
    throw error;
  }

  scheduleBookingProcessing(booking.id);
  return toBookingDetail(booking);
}

export async function listUserBookings(
  userId: string,
  filters: BookingFiltersQuery,
): Promise<PaginatedResult<BookingSummary>> {
  const [bookings, total] = await findBookingsForUser(userId, {
    status: filters.status as BookingStatus | undefined,
    from: filters.from,
    to: filters.to,
    page: filters.page,
    limit: filters.limit,
  });

  return {
    items: bookings.map(toBookingSummary),
    meta: buildPaginationMeta(filters.page, filters.limit, total),
  };
}

export async function getBookingDetails(
  userId: string,
  bookingId: string,
): Promise<BookingDetails> {
  const booking = await findBookingDetailForUser(userId, bookingId);
  if (!booking) {
    throw notFound("Booking not found");
  }

  return toBookingDetail(booking);
}

export async function cancelBooking(userId: string, bookingId: string): Promise<BookingDetails> {
  const updatedBooking = await prisma.$transaction(async (tx) => {
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "bookings"
      WHERE "id" = ${bookingId} AND "user_id" = ${userId}
      FOR UPDATE
    `;

    if (lockedRows.length === 0) {
      throw notFound("Booking not found");
    }

    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      select: bookingDetailSelect,
    });

    if (booking.status === BookingStatus.CANCELLED) {
      throw conflict("Booking is already cancelled");
    }

    if (booking.status === BookingStatus.EXPIRED) {
      throw badRequest("Expired bookings cannot be cancelled");
    }

    if (booking.status === BookingStatus.REJECTED) {
      throw badRequest("Rejected bookings cannot be cancelled");
    }

    assertBookingStatusTransition(booking.status, BookingStatus.CANCELLED);

    const payments = await tx.payment.findMany({
      where: { bookingId: booking.id },
      select: {
        id: true,
        status: true,
        gatewayPaymentId: true,
        gatewayResponse: true,
      },
    });

    for (const payment of payments) {
      if (payment.status === PaymentStatus.PENDING) {
        assertPaymentStatusTransition(payment.status, PaymentStatus.CANCELLED);

        if (!payment.gatewayPaymentId) {
          const gatewayResponse = appendGatewayHistory(
            payment.gatewayResponse,
            "local_cancellation",
            {
              simulated: true,
              localSimulation: true,
              reason: "Payment had no gateway identifier",
            },
          );
          await tx.payment.update({
            where: { id: payment.id },
            data: { status: PaymentStatus.CANCELLED, gatewayResponse },
          });
          continue;
        }

        const result = await paymentGatewayClient.cancelPayment(payment.gatewayPaymentId);
        if (result.internalStatus !== PaymentStatus.CANCELLED) {
          throw new PaymentGatewayError(
            "invalid_response",
            "Payment gateway did not confirm the cancellation",
            { unknownResult: true },
          );
        }

        const gatewayResponse = appendGatewayHistory(
          payment.gatewayResponse,
          "cancellation",
          result.rawResponse,
        );
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.CANCELLED,
            ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
            gatewayResponse,
          },
        });
      } else if (payment.status === PaymentStatus.APPROVED) {
        assertPaymentStatusTransition(payment.status, PaymentStatus.REFUNDED);

        if (!payment.gatewayPaymentId) {
          throw conflict("Approved payment cannot be refunded without a gateway identifier");
        }

        const result = await paymentGatewayClient.refundPayment(payment.gatewayPaymentId);
        if (result.internalStatus !== PaymentStatus.REFUNDED) {
          throw new PaymentGatewayError(
            "invalid_response",
            "Payment gateway did not confirm the refund",
            { unknownResult: true },
          );
        }

        const gatewayResponse = appendGatewayHistory(
          payment.gatewayResponse,
          "refund",
          result.rawResponse,
        );
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.REFUNDED,
            ...(result.gatewayPaymentId ? { gatewayPaymentId: result.gatewayPaymentId } : {}),
            gatewayResponse,
          },
        });
      }
    }

    return tx.booking.update({
      where: { id: booking.id },
      data: { status: BookingStatus.CANCELLED },
      select: bookingDetailSelect,
    });
  });

  return toBookingDetail(updatedBooking);
}
