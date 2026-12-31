export const RESERVATION_SEARCH_STORAGE_KEY = "alucar:reservation-search";

export interface ReservationSearch {
  pickupLocation: string;
  pickupDate: string;
  returnDate: string;
  pickupTime: string;
  returnTime: string;
}

export function loadReservationSearch(): ReservationSearch | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const stored = window.localStorage.getItem(RESERVATION_SEARCH_STORAGE_KEY);
    if (!stored) {
      return null;
    }

    const value = JSON.parse(stored) as Partial<ReservationSearch>;
    if (
      typeof value.pickupLocation !== "string" ||
      typeof value.pickupDate !== "string" ||
      typeof value.returnDate !== "string" ||
      typeof value.pickupTime !== "string"
    ) {
      return null;
    }

    return {
      pickupLocation: value.pickupLocation,
      pickupDate: value.pickupDate,
      returnDate: value.returnDate,
      pickupTime: value.pickupTime,
      returnTime: typeof value.returnTime === "string" ? value.returnTime : value.pickupTime,
    };
  } catch {
    return null;
  }
}

export function saveReservationSearch(search: ReservationSearch): void {
  try {
    window.localStorage.setItem(RESERVATION_SEARCH_STORAGE_KEY, JSON.stringify(search));
  } catch {
    // The reservation flow can still continue when browser storage is unavailable.
  }
}
