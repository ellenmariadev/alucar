import { API_V1_URL } from "@/lib/config/api";
import type { ApiErrorDetail } from "@/lib/types/auth";
import type {
  BookingDetails,
  BookingList,
  BookingListMeta,
  BookingListQuery,
  BookingSummary,
  CreateBookingInput,
  PaymentDetails,
} from "@/lib/types/booking";

interface ApiErrorBody {
  code: string;
  message: string;
  details?: ApiErrorDetail[];
}

type ApiEnvelope<T> =
  { success: true; data: T; meta?: BookingListMeta } | { success: false; error: ApiErrorBody };

export class BookingApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details?: ApiErrorDetail[],
  ) {
    super(message);
    this.name = "BookingApiError";
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

async function requestEnvelope<T>(
  path: string,
  accessToken: string,
  fallbackMessage: string,
  init: RequestInit = {},
): Promise<{ data: T; meta?: BookingListMeta }> {
  let response: Response;

  try {
    response = await fetch(`${API_V1_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...init.headers,
      },
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }

    throw new BookingApiError(
      `${fallbackMessage} Check your connection and try again.`,
      0,
      "NETWORK_ERROR",
    );
  }

  const body = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !body || body.success === false) {
    const error = body && body.success === false ? body.error : undefined;
    throw new BookingApiError(
      error?.message ?? `${fallbackMessage} Please try again.`,
      response.status,
      error?.code,
      error?.details,
    );
  }

  return { data: body.data, meta: body.meta };
}

async function request<T>(
  path: string,
  accessToken: string,
  fallbackMessage: string,
  init: RequestInit = {},
): Promise<T> {
  const result = await requestEnvelope<T>(path, accessToken, fallbackMessage, init);
  return result.data;
}

export function createBooking(
  input: CreateBookingInput,
  accessToken: string,
): Promise<BookingDetails> {
  return request<BookingDetails>("/bookings", accessToken, "Unable to create the booking.", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function listBookings(
  accessToken: string,
  query: BookingListQuery = {},
  signal?: AbortSignal,
): Promise<BookingList> {
  const params = new URLSearchParams();

  if (query.page !== undefined) {
    params.set("page", String(query.page));
  }

  if (query.limit !== undefined) {
    params.set("limit", String(query.limit));
  }

  if (query.status) {
    params.set("status", query.status);
  }

  const queryString = params.toString();

  return requestEnvelope<BookingSummary[]>(
    `/bookings${queryString ? `?${queryString}` : ""}`,
    accessToken,
    "Unable to load your bookings.",
    { signal },
  ).then(({ data, meta }) => ({
    data,
    meta: meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      total: data.length,
      totalPages: 1,
    },
  }));
}

export function getBooking(
  bookingId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<BookingDetails> {
  return request<BookingDetails>(
    `/bookings/${encodeURIComponent(bookingId)}`,
    accessToken,
    "Unable to load the booking.",
    { signal },
  );
}

export function cancelBooking(bookingId: string, accessToken: string): Promise<BookingDetails> {
  return request<BookingDetails>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    accessToken,
    "Unable to cancel the booking.",
    { method: "PATCH" },
  );
}

export function createPayment(
  bookingId: string,
  accessToken: string,
  idempotencyKey: string,
): Promise<PaymentDetails> {
  return request<PaymentDetails>("/payments", accessToken, "Unable to create the payment.", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ bookingId, method: "PIX" }),
  });
}

export function getPayment(
  paymentId: string,
  accessToken: string,
  signal?: AbortSignal,
): Promise<PaymentDetails> {
  return request<PaymentDetails>(
    `/payments/${encodeURIComponent(paymentId)}`,
    accessToken,
    "Unable to load the payment.",
    { signal },
  );
}

export function approvePayment(paymentId: string, accessToken: string): Promise<PaymentDetails> {
  return request<PaymentDetails>(
    `/payments/${encodeURIComponent(paymentId)}/approve`,
    accessToken,
    "Unable to approve the sandbox payment.",
    { method: "POST" },
  );
}

export function declinePayment(paymentId: string, accessToken: string): Promise<PaymentDetails> {
  return request<PaymentDetails>(
    `/payments/${encodeURIComponent(paymentId)}/decline`,
    accessToken,
    "Unable to decline the sandbox payment.",
    { method: "POST" },
  );
}
