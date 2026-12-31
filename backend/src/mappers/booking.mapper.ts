import { BookingStatus } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import type { BookingDetailRecord, BookingListRecord } from "../repositories/booking.repository.js";
import type { BookingDetails, BookingSummary } from "../types/booking.js";
import { calculateRentalDays } from "../utils/dates.js";

function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toBookingSummary(booking: BookingListRecord): BookingSummary {
  return {
    id: booking.id,
    vehicleId: booking.vehicleId,
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    pickupLocation: booking.pickupLocation,
    pickupTime: booking.pickupTime,
    returnTime: booking.returnTime,
    totalDays: calculateRentalDays(toIsoDate(booking.startDate), toIsoDate(booking.endDate)),
    totalAmount: booking.totalAmount.toFixed(2),
    status: booking.status,
    statusReason: booking.statusReason,
    expiresAt: booking.expiresAt ? booking.expiresAt.toISOString() : null,
    processingExpectedAt:
      booking.status === BookingStatus.PROCESSING
        ? new Date(booking.createdAt.getTime() + env.BOOKING_PROCESSING_DELAY_MS).toISOString()
        : null,
    createdAt: booking.createdAt.toISOString(),
    vehicle: {
      id: booking.vehicle.id,
      brand: booking.vehicle.brand,
      model: booking.vehicle.model,
      year: booking.vehicle.year,
      imageUrl: booking.vehicle.imageUrl,
      location: booking.vehicle.location,
    },
  };
}

export function toBookingDetail(booking: BookingDetailRecord): BookingDetails {
  const summary = toBookingSummary(booking);
  const dailyRate = (booking.dailyRateSnapshot ?? booking.vehicle.dailyRate).toFixed(2);

  return {
    ...summary,
    updatedAt: booking.updatedAt.toISOString(),
    dailyRate,
    vehicle: {
      ...summary.vehicle,
      dailyRate: booking.vehicle.dailyRate.toFixed(2),
    },
    payments: [...booking.payments]
      .sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime())
      .map((payment) => ({
        id: payment.id,
        amount: payment.amount.toFixed(2),
        method: payment.method,
        status: payment.status,
        createdAt: payment.createdAt.toISOString(),
      })),
  };
}
