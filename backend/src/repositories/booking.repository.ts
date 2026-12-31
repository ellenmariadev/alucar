import { prisma } from "../config/prisma.js";
import type { BookingStatus, Prisma } from "../generated/prisma/client.js";
import { parseDateOnlyToUtc } from "../utils/dates.js";

export const bookingBaseSelect = {
  id: true,
  userId: true,
  vehicleId: true,
  startDate: true,
  endDate: true,
  pickupLocation: true,
  pickupTime: true,
  returnTime: true,
  totalAmount: true,
  dailyRateSnapshot: true,
  status: true,
  statusReason: true,
  expiresAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

const vehicleSummarySelect = {
  id: true,
  brand: true,
  model: true,
  year: true,
  imageUrl: true,
  location: true,
} as const;

const vehicleDetailSelect = {
  ...vehicleSummarySelect,
  dailyRate: true,
} as const;

const paymentSummarySelect = {
  id: true,
  amount: true,
  method: true,
  status: true,
  createdAt: true,
} as const;

export const bookingListSelect = {
  ...bookingBaseSelect,
  vehicle: { select: vehicleSummarySelect },
} as const;

export const bookingDetailSelect = {
  ...bookingBaseSelect,
  vehicle: { select: vehicleDetailSelect },
  payments: { select: paymentSummarySelect },
} as const;

export interface BookingListFilters {
  status?: BookingStatus;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

export function findBookingsForUser(userId: string, filters: BookingListFilters) {
  const where: Prisma.BookingWhereInput = { userId };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.from) {
    where.startDate = { gte: parseDateOnlyToUtc(filters.from) };
  }

  if (filters.to) {
    where.endDate = { lte: parseDateOnlyToUtc(filters.to) };
  }

  const skip = (filters.page - 1) * filters.limit;

  return Promise.all([
    prisma.booking.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: filters.limit,
      select: bookingListSelect,
    }),
    prisma.booking.count({ where }),
  ]);
}

export function findBookingDetailForUser(userId: string, bookingId: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, userId },
    select: bookingDetailSelect,
  });
}

export type BookingListRecord = Awaited<ReturnType<typeof findBookingsForUser>>[0][number];
export type BookingDetailRecord = NonNullable<Awaited<ReturnType<typeof findBookingDetailForUser>>>;
