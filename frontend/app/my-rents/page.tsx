"use client";

/* eslint-disable @next/next/no-img-element -- Vehicle image hosts are defined dynamically by the API. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Loader2, RefreshCw } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useAuth } from "@/components/auth/auth-provider";
import { Footer } from "@/components/shared/footer";
import { Header } from "@/components/shared/header";
import { Button, buttonVariants } from "@/components/ui/button";
import { StatusBadge, type StatusBadgeTone } from "@/components/ui/status-badge";
import { cancelBooking, getBooking, listBookings } from "@/lib/services/booking.service";
import type {
  BookingDetails,
  BookingListMeta,
  BookingPayment,
  BookingStatus,
  BookingSummary,
  PaymentStatus,
} from "@/lib/types/booking";
import { formatBrl } from "@/lib/utils/currency";

const PAGE_SIZE = 10;
const cancellableStatuses: readonly BookingStatus[] = [
  "PROCESSING",
  "AWAITING_PAYMENT",
  "CONFIRMED",
];

const bookingStatusLabels: Record<BookingStatus, string> = {
  PROCESSING: "Processing reservation",
  AWAITING_PAYMENT: "Ready for payment",
  CONFIRMED: "Confirmed",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
  REJECTED: "Rejected",
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  DECLINED: "Declined",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  EXPIRED: "Expired",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

function bookingStatusTone(status: BookingStatus): StatusBadgeTone {
  if (status === "CONFIRMED") {
    return "success";
  }

  if (status === "PROCESSING") {
    return "progress";
  }

  if (status === "AWAITING_PAYMENT") {
    return "warning";
  }

  if (status === "REJECTED") {
    return "danger";
  }

  return "neutral";
}

function paymentStatusTone(status: PaymentStatus): StatusBadgeTone {
  if (status === "APPROVED") {
    return "success";
  }

  if (status === "PENDING") {
    return "progress";
  }

  if (status === "DECLINED" || status === "FAILED") {
    return "danger";
  }

  if (status === "EXPIRED") {
    return "warning";
  }

  return "neutral";
}

function formatDate(value: string): string {
  const dateOnly = value.slice(0, 10);
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateOnly) ? `${dateOnly}T00:00:00.000Z` : value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateFormatter.format(date);
}

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateTimeFormatter.format(date);
}

function getLatestPayment(detail: BookingDetails | undefined): BookingPayment | null {
  if (!detail || detail.payments.length === 0) {
    return null;
  }

  return [...detail.payments].sort(
    (first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt),
  )[0];
}

function rememberBookingForFlow(booking: BookingSummary): void {
  try {
    window.localStorage.setItem(`alucar:booking:${booking.vehicleId}`, booking.id);
  } catch {
    // The booking page can still load without browser storage.
  }
}

function MyRentsContent() {
  const { session } = useAuth();
  const accessToken = session?.accessToken;
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [meta, setMeta] = useState<BookingListMeta | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, BookingDetails>>({});
  const [detailLoadingIds, setDetailLoadingIds] = useState<Record<string, boolean>>({});
  const [detailErrors, setDetailErrors] = useState<Record<string, string | undefined>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{
    bookingId: string;
    message: string;
  } | null>(null);
  const requestIdRef = useRef(0);
  const manualRefreshRef = useRef(false);
  const detailInFlightRef = useRef<Set<string>>(new Set());
  const cancelLock = useRef(false);

  useEffect(() => {
    const token = accessToken;
    if (!token) {
      return;
    }

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    const isManualRefresh = manualRefreshRef.current;
    manualRefreshRef.current = false;

    const authToken = token;

    async function load(): Promise<void> {
      try {
        const result = await listBookings(authToken, { page, limit: PAGE_SIZE }, controller.signal);

        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        setBookings(result.data);
        setMeta(result.meta);
        setError(null);
        if (!isManualRefresh) {
          setIsLoading(false);
        }

        const detailPromises = result.data.map(async (bookingItem) => {
          if (detailInFlightRef.current.has(bookingItem.id)) {
            return;
          }

          detailInFlightRef.current.add(bookingItem.id);

          try {
            const detail = await getBooking(bookingItem.id, authToken, controller.signal);
            if (controller.signal.aborted || requestId !== requestIdRef.current) {
              return;
            }

            setDetails((current) => ({ ...current, [bookingItem.id]: detail }));
            setDetailErrors((current) => ({ ...current, [bookingItem.id]: undefined }));
          } catch {
            // The expanded view offers a retry if detail prefetching fails.
          } finally {
            detailInFlightRef.current.delete(bookingItem.id);
          }
        });

        await Promise.all(detailPromises);
      } catch (loadError) {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        setError(
          loadError instanceof Error ? loadError.message : "Unable to load your reservations.",
        );
      } finally {
        if (!controller.signal.aborted && requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [accessToken, page, reloadKey]);

  function refresh(): void {
    if (isLoading || isRefreshing) {
      return;
    }

    manualRefreshRef.current = true;
    setIsRefreshing(true);
    setActionError(null);
    setReloadKey((current) => current + 1);
  }

  function retryLoad(): void {
    if (isLoading) {
      return;
    }

    setError(null);
    setIsLoading(true);
    manualRefreshRef.current = false;
    setReloadKey((current) => current + 1);
  }

  function changePage(nextPage: number): void {
    if (nextPage === page || isLoading) {
      return;
    }

    setExpandedId(null);
    setConfirmCancelId(null);
    setActionError(null);
    setError(null);
    setIsLoading(true);
    setPage(nextPage);
  }

  async function loadDetail(bookingId: string): Promise<void> {
    if (!accessToken || detailInFlightRef.current.has(bookingId)) {
      return;
    }

    detailInFlightRef.current.add(bookingId);
    setDetailLoadingIds((current) => ({ ...current, [bookingId]: true }));
    setDetailErrors((current) => ({ ...current, [bookingId]: undefined }));

    try {
      const detail = await getBooking(bookingId, accessToken);
      setDetails((current) => ({ ...current, [bookingId]: detail }));
    } catch (detailError) {
      setDetailErrors((current) => ({
        ...current,
        [bookingId]:
          detailError instanceof Error
            ? detailError.message
            : "Unable to load reservation details.",
      }));
    } finally {
      detailInFlightRef.current.delete(bookingId);
      setDetailLoadingIds((current) => ({ ...current, [bookingId]: false }));
    }
  }

  function toggleDetails(bookingId: string): void {
    if (expandedId === bookingId) {
      setExpandedId(null);
      return;
    }

    setExpandedId(bookingId);
    setConfirmCancelId(null);
    setActionError(null);

    if (!details[bookingId] && !detailInFlightRef.current.has(bookingId)) {
      void loadDetail(bookingId);
    }
  }

  async function handleCancel(bookingId: string): Promise<void> {
    if (!accessToken || cancelLock.current) {
      return;
    }

    cancelLock.current = true;
    setCancellingId(bookingId);
    setActionError(null);

    try {
      const updated = await cancelBooking(bookingId, accessToken);
      setDetails((current) => ({ ...current, [bookingId]: updated }));
      setBookings((current) =>
        current.map((bookingItem) =>
          bookingItem.id === bookingId
            ? {
                ...bookingItem,
                status: updated.status,
                statusReason: updated.statusReason,
                expiresAt: updated.expiresAt,
              }
            : bookingItem,
        ),
      );
      setConfirmCancelId(null);
    } catch (cancelError) {
      setActionError({
        bookingId,
        message:
          cancelError instanceof Error ? cancelError.message : "Unable to cancel reservation.",
      });
    } finally {
      cancelLock.current = false;
      setCancellingId(null);
    }
  }

  const hasBookings = bookings.length > 0;

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <section className="relative overflow-hidden pb-10 pt-28 lg:pt-36">
        <Header />
        <div className="mx-auto w-full max-w-[1500px] px-6 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-caption font-medium uppercase tracking-[0.2em] text-primary">
                My rents
              </p>
              <h1 className="mt-2 text-h3 font-bold text-white lg:text-h2">My reservations</h1>
              <p className="mt-2 max-w-xl text-small text-neutral">
                Track your reservations, resume pending payments, and review payment attempts.
              </p>
            </div>
            <Button
              variant="outline"
              leftIcon={<RefreshCw />}
              isLoading={isRefreshing}
              disabled={isLoading}
              onClick={refresh}
            >
              Refresh
            </Button>
          </div>
        </div>
      </section>

      <main className="relative isolate mx-auto w-full max-w-[1500px] flex-1 overflow-hidden px-6 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute -top-28 left-[-8%] size-[26rem] rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute right-[-10%] top-1/3 size-[24rem] rounded-full bg-info/10 blur-[120px]" />
        </div>
        {isLoading && !hasBookings ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="size-icon-lg animate-spin text-primary" aria-hidden="true" />
            <span className="sr-only">Loading your reservations</span>
          </div>
        ) : error && !hasBookings ? (
          <div
            className="glass-panel rounded-2xl border-error/40 bg-error/10 px-6 py-10 text-center"
            role="alert"
          >
            <h2 className="text-h4 font-bold text-white">Unable to load reservations</h2>
            <p className="mx-auto mt-2 max-w-md text-small text-error">{error}</p>
            <Button variant="outline" className="mt-5" onClick={retryLoad}>
              Try again
            </Button>
          </div>
        ) : !hasBookings ? (
          <div className="glass-panel rounded-2xl px-6 py-14 text-center">
            <h2 className="text-h4 font-bold text-white">No reservations yet</h2>
            <p className="mx-auto mt-2 max-w-md text-small text-neutral">
              When you request a reservation, it will appear here with its status and payment
              attempts.
            </p>
            <Link
              href="/#fleet"
              className={buttonVariants({ variant: "primary", size: "lg" }) + " mt-6"}
            >
              Browse cars
            </Link>
          </div>
        ) : (
          <>
            {error ? (
              <div
                className="mb-6 flex flex-col gap-3 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-small text-error sm:flex-row sm:items-center sm:justify-between"
                role="alert"
              >
                <span>{error}</span>
                <Button size="sm" variant="outline" onClick={retryLoad}>
                  Try again
                </Button>
              </div>
            ) : null}

            <ul className={isLoading ? "space-y-4 opacity-60" : "space-y-4"}>
              {bookings.map((booking) => {
                const detail = details[booking.id];
                const latestPayment = getLatestPayment(detail);
                const latestPaymentStatus = latestPayment?.status ?? null;
                const detailError = detailErrors[booking.id];
                const detailLoading = Boolean(detailLoadingIds[booking.id]);
                const isExpanded = expandedId === booking.id;
                const canCancel = cancellableStatuses.includes(booking.status);
                const isCancelling = cancellingId === booking.id;
                const bookingActionError =
                  actionError?.bookingId === booking.id ? actionError.message : null;
                const paymentAttempts = detail
                  ? [...detail.payments].sort(
                      (first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt),
                    )
                  : [];
                const canResume =
                  booking.status === "AWAITING_PAYMENT" ||
                  booking.status === "PROCESSING" ||
                  booking.status === "CONFIRMED";
                const resumeLabel =
                  booking.status === "AWAITING_PAYMENT"
                    ? "Resume payment"
                    : booking.status === "PROCESSING"
                      ? "View status"
                      : "View reservation";

                return (
                  <li key={booking.id}>
                    <article className="glass-panel rounded-2xl p-4 sm:p-5">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        <img
                          src={booking.vehicle.imageUrl}
                          alt={`${booking.vehicle.brand} ${booking.vehicle.model}`}
                          loading="lazy"
                          className="aspect-[16/10] w-full rounded-lg bg-background object-cover sm:w-52 sm:shrink-0"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <h2 className="text-h5 font-bold text-white">
                                {booking.vehicle.year} {booking.vehicle.brand}{" "}
                                {booking.vehicle.model}
                              </h2>
                              <p className="mt-1 text-caption text-neutral">
                                {booking.pickupLocation ?? booking.vehicle.location}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge tone={bookingStatusTone(booking.status)}>
                                {bookingStatusLabels[booking.status]}
                              </StatusBadge>
                              {detail ? (
                                latestPaymentStatus ? (
                                  <StatusBadge tone={paymentStatusTone(latestPaymentStatus)}>
                                    Payment · {paymentStatusLabels[latestPaymentStatus]}
                                  </StatusBadge>
                                ) : (
                                  <StatusBadge tone="neutral">No payment attempt</StatusBadge>
                                )
                              ) : detailError ? (
                                <StatusBadge tone="neutral">Payment status unavailable</StatusBadge>
                              ) : (
                                <StatusBadge tone="progress">Checking payment...</StatusBadge>
                              )}
                            </div>
                          </div>

                          <dl className="mt-4 grid gap-2 text-small sm:grid-cols-2">
                            <div className="flex gap-1.5">
                              <dt className="text-neutral">Pickup:</dt>
                              <dd className="text-white">
                                {formatDate(booking.startDate)}
                                {booking.pickupTime ? ` at ${booking.pickupTime}` : ""}
                              </dd>
                            </div>
                            <div className="flex gap-1.5">
                              <dt className="text-neutral">Return:</dt>
                              <dd className="text-white">
                                {formatDate(booking.endDate)}
                                {booking.returnTime ? ` at ${booking.returnTime}` : ""}
                              </dd>
                            </div>
                            <div className="flex gap-1.5">
                              <dt className="text-neutral">Duration:</dt>
                              <dd className="text-white">
                                {booking.totalDays} {booking.totalDays === 1 ? "day" : "days"}
                              </dd>
                            </div>
                            <div className="flex gap-1.5">
                              <dt className="text-neutral">Total:</dt>
                              <dd className="font-bold text-white">
                                {formatBrl(booking.totalAmount)}
                              </dd>
                            </div>
                          </dl>

                          {booking.statusReason && !isExpanded ? (
                            <p className="mt-3 text-caption text-error">{booking.statusReason}</p>
                          ) : null}

                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            {canResume ? (
                              <Link
                                href={`/booking/${booking.vehicleId}`}
                                onClick={() => rememberBookingForFlow(booking)}
                                className={buttonVariants({
                                  variant:
                                    booking.status === "AWAITING_PAYMENT" ? "primary" : "outline",
                                  size: "sm",
                                })}
                              >
                                {resumeLabel}
                              </Link>
                            ) : null}
                            <Button
                              variant="secondary"
                              size="sm"
                              leftIcon={isExpanded ? <ChevronUp /> : <ChevronDown />}
                              aria-expanded={isExpanded}
                              aria-controls={`booking-details-${booking.id}`}
                              onClick={() => toggleDetails(booking.id)}
                            >
                              {isExpanded ? "Hide details" : "Show details"}
                            </Button>
                            {canCancel && confirmCancelId !== booking.id ? (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={Boolean(cancellingId)}
                                onClick={() => {
                                  setConfirmCancelId(booking.id);
                                  setActionError(null);
                                }}
                              >
                                Cancel reservation
                              </Button>
                            ) : null}
                          </div>

                          {canCancel && confirmCancelId === booking.id ? (
                            <div className="mt-3 flex flex-col gap-3 rounded-lg border border-error/40 bg-error/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                              <p className="text-caption text-error">
                                Cancel this reservation? This action cannot be undone.
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={isCancelling}
                                  onClick={() => setConfirmCancelId(null)}
                                >
                                  Keep reservation
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  isLoading={isCancelling}
                                  disabled={Boolean(cancellingId) && !isCancelling}
                                  onClick={() => void handleCancel(booking.id)}
                                >
                                  Confirm cancellation
                                </Button>
                              </div>
                            </div>
                          ) : null}

                          {bookingActionError ? (
                            <p className="mt-3 text-caption text-error" role="alert">
                              {bookingActionError}
                            </p>
                          ) : null}

                          {isExpanded ? (
                            <section id={`booking-details-${booking.id}`} className="mt-4 pt-4">
                              {detail ? (
                                <div className="space-y-4">
                                  <dl className="grid gap-2 text-small sm:grid-cols-2">
                                    <div className="flex gap-1.5">
                                      <dt className="text-neutral">Pickup location:</dt>
                                      <dd className="text-white">{detail.pickupLocation ?? "—"}</dd>
                                    </div>
                                    <div className="flex gap-1.5">
                                      <dt className="text-neutral">Pickup time:</dt>
                                      <dd className="text-white">{detail.pickupTime ?? "—"}</dd>
                                    </div>
                                    <div className="flex gap-1.5">
                                      <dt className="text-neutral">Return time:</dt>
                                      <dd className="text-white">{detail.returnTime ?? "—"}</dd>
                                    </div>
                                    <div className="flex gap-1.5">
                                      <dt className="text-neutral">Latest payment:</dt>
                                      <dd className="text-white">
                                        {latestPaymentStatus
                                          ? paymentStatusLabels[latestPaymentStatus]
                                          : "No payment attempt"}
                                      </dd>
                                    </div>
                                  </dl>

                                  {detail.statusReason ? (
                                    <div className="rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-caption text-error">
                                      <span className="font-medium">Status reason: </span>
                                      {detail.statusReason}
                                    </div>
                                  ) : null}

                                  <div>
                                    <h3 className="text-small font-bold text-white">
                                      Payment attempts ({paymentAttempts.length})
                                    </h3>
                                    {paymentAttempts.length === 0 ? (
                                      <p className="mt-2 text-caption text-neutral">
                                        No payment attempts yet.
                                      </p>
                                    ) : (
                                      <ul className="mt-3 space-y-2">
                                        {paymentAttempts.map((payment) => (
                                          <li
                                            key={payment.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white-20 bg-black/10 px-3 py-2 text-caption"
                                          >
                                            <div className="flex flex-wrap items-center gap-2">
                                              <span className="font-medium text-white">
                                                {formatBrl(payment.amount)}
                                              </span>
                                              <span className="text-neutral">{payment.method}</span>
                                              <span className="text-neutral">
                                                #{payment.id.slice(0, 8)}
                                              </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                              <StatusBadge tone={paymentStatusTone(payment.status)}>
                                                {paymentStatusLabels[payment.status]}
                                              </StatusBadge>
                                              <time
                                                className="text-neutral"
                                                dateTime={payment.createdAt}
                                              >
                                                {formatDateTime(payment.createdAt)}
                                              </time>
                                            </div>
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </div>
                                </div>
                              ) : detailError ? (
                                <div
                                  className="rounded-lg border border-error/40 bg-error/10 p-3 text-small text-error"
                                  role="alert"
                                >
                                  <p>{detailError}</p>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-3"
                                    isLoading={detailLoading}
                                    onClick={() => void loadDetail(booking.id)}
                                  >
                                    Try again
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-caption text-neutral">
                                  <Loader2
                                    className="size-icon-sm animate-spin text-primary"
                                    aria-hidden="true"
                                  />
                                  Loading reservation details...
                                </div>
                              )}
                            </section>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>

            {meta && meta.totalPages > 1 ? (
              <div className="mt-8 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-caption text-neutral">
                  Page {meta.page} of {meta.totalPages} · {meta.total} reservations
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={meta.page <= 1 || isLoading}
                    onClick={() => changePage(meta.page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={meta.page >= meta.totalPages || isLoading}
                    onClick={() => changePage(meta.page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function MyRentsPage() {
  return (
    <ProtectedRoute>
      <MyRentsContent />
    </ProtectedRoute>
  );
}
