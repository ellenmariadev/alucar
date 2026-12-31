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
    totalDays: calculateRentalDays(toIsoDate(booking.startDate), toIsoDate(booking.endDate)),
    totalAmount: booking.totalAmount.toFixed(2),
    status: booking.status,
    expiresAt: booking.expiresAt ? booking.expiresAt.toISOString() : null,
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

  return {
    ...summary,
    updatedAt: booking.updatedAt.toISOString(),
    dailyRate: booking.vehicle.dailyRate.toFixed(2),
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
