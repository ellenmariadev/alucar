import type { ReservationSearch } from "@/lib/reservation-search";

export type BookingFieldErrors = Partial<Record<keyof ReservationSearch, string>>;

function parseUtcDate(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    return null;
  }

  return timestamp;
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function getRentalDays(startDate: string, endDate: string): number {
  const start = parseUtcDate(startDate);
  const end = parseUtcDate(endDate);

  if (start === null || end === null || end <= start) {
    return 0;
  }

  return Math.round((end - start) / 86_400_000);
}

export function validateBooking(search: ReservationSearch): BookingFieldErrors {
  const errors: BookingFieldErrors = {};
  const today = new Date().toISOString().slice(0, 10);
  const start = parseUtcDate(search.pickupDate);
  const end = parseUtcDate(search.returnDate);

  if (!search.pickupLocation.trim()) {
    errors.pickupLocation = "Select a pickup location.";
  }

  if (start === null) {
    errors.pickupDate = "Select a valid pickup date.";
  } else if (search.pickupDate < today) {
    errors.pickupDate = "Pickup date cannot be in the past.";
  }

  if (end === null) {
    errors.returnDate = "Select a valid return date.";
  } else if (start !== null && end <= start) {
    errors.returnDate = "Return date must be after the pickup date.";
  }

  const rentalDays = getRentalDays(search.pickupDate, search.returnDate);
  if (rentalDays > 90) {
    errors.returnDate = "Reservations cannot exceed 90 days.";
  }

  if (!search.pickupTime.trim()) {
    errors.pickupTime = "Select a pickup time.";
  } else if (!isValidTime(search.pickupTime)) {
    errors.pickupTime = "Select a valid pickup time.";
  }

  if (!search.returnTime.trim()) {
    errors.returnTime = "Select a return time.";
  } else if (!isValidTime(search.returnTime)) {
    errors.returnTime = "Select a valid return time.";
  }

  return errors;
}
