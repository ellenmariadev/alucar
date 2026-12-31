import { prisma } from "../config/prisma.js";

export const paymentSelect = {
  id: true,
  bookingId: true,
  idempotencyKey: true,
  gatewayPaymentId: true,
  amount: true,
  currency: true,
  method: true,
  status: true,
  pixCode: true,
  gatewayResponse: true,
  confirmedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function findPaymentForUser(userId: string, paymentId: string) {
  return prisma.payment.findFirst({
    where: {
      id: paymentId,
      booking: { userId },
    },
    select: paymentSelect,
  });
}

export function findPaymentById(paymentId: string) {
  return prisma.payment.findUnique({
    where: { id: paymentId },
    select: paymentSelect,
  });
}

export type PaymentRecord = NonNullable<Awaited<ReturnType<typeof findPaymentForUser>>>;
