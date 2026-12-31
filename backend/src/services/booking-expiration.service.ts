import { BookingStatus, PaymentStatus, type Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

type ExpirationDb = Pick<Prisma.TransactionClient, "booking" | "payment">;

export const EXPIRED_BOOKING_REASON = "Payment deadline expired.";

export async function expireBookingAndPendingPayments(
  db: ExpirationDb,
  bookingId: string,
  reason: string = EXPIRED_BOOKING_REASON,
): Promise<boolean> {
  const result = await db.booking.updateMany({
    where: {
      id: bookingId,
      status: BookingStatus.AWAITING_PAYMENT,
    },
    data: {
      status: BookingStatus.EXPIRED,
      statusReason: reason,
    },
  });

  if (result.count === 0) {
    return false;
  }

  await db.payment.updateMany({
    where: {
      bookingId,
      status: PaymentStatus.PENDING,
    },
    data: { status: PaymentStatus.EXPIRED },
  });

  return true;
}

export async function expireOverdueBookings(now: Date = new Date()): Promise<number> {
  const overdueBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.AWAITING_PAYMENT,
      expiresAt: { not: null, lte: now },
    },
    select: { id: true },
  });

  let expiredCount = 0;
  for (const booking of overdueBookings) {
    const expired = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "bookings" WHERE "id" = ${booking.id} FOR UPDATE`;
      return expireBookingAndPendingPayments(tx, booking.id);
    });

    if (expired) {
      expiredCount += 1;
    }
  }

  return expiredCount;
}
