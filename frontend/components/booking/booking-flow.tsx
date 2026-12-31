"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { BookingApproval } from "@/components/booking/booking-approval";
import { BookingConfirmation } from "@/components/booking/booking-confirmation";
import { BookingForm } from "@/components/booking/booking-form";
import { BookingHeader } from "@/components/booking/booking-header";
import { BookingPayment } from "@/components/booking/booking-payment";
import { BookingStepper } from "@/components/booking/booking-stepper";
import { BookingSummary } from "@/components/booking/booking-summary";
import { Footer } from "@/components/shared/footer";
import { Header } from "@/components/shared/header";
import { Button } from "@/components/ui/button";
import {
  loadReservationSearch,
  saveReservationSearch,
  type ReservationSearch,
} from "@/lib/reservation-search";
import {
  createBooking,
  createPayment,
  getBooking,
  getPayment,
  simulatePayment,
} from "@/lib/services/booking.service";
import { getVehicleAvailability, getVehicleById } from "@/lib/services/vehicle.service";
import type { BookingDetails, PaymentDetails, PaymentSimulationAction } from "@/lib/types/booking";
import type { Vehicle } from "@/lib/types/vehicle";

const emptySearch: ReservationSearch = {
  pickupLocation: "",
  pickupDate: "",
  returnDate: "",
  pickupTime: "10:00",
  returnTime: "10:00",
};

function bookingStorageKey(vehicleId: string): string {
  return `alucar:booking:${vehicleId}`;
}

function normalizeLocation(value: string): string {
  return value.trim().toLocaleLowerCase("pt-BR");
}

function resolveSavedSearch(
  savedSearch: ReservationSearch | null,
  vehicleLocation: string,
): ReservationSearch {
  const fallback = { ...emptySearch, pickupLocation: vehicleLocation };

  if (
    !savedSearch ||
    normalizeLocation(savedSearch.pickupLocation) !== normalizeLocation(vehicleLocation)
  ) {
    return fallback;
  }

  return { ...savedSearch, pickupLocation: vehicleLocation };
}

interface BookingFlowProps {
  vehicleId: string;
}

export function BookingFlow({ vehicleId }: BookingFlowProps) {
  const { session } = useAuth();
  const accessToken = session?.accessToken;
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [payment, setPayment] = useState<PaymentDetails | null>(null);
  const [search, setSearch] = useState<ReservationSearch>(emptySearch);
  const [paymentStarted, setPaymentStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [simulatingAction, setSimulatingAction] = useState<PaymentSimulationAction | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const submissionLock = useRef(false);
  const paymentAttemptLock = useRef(false);
  const simulationLock = useRef(false);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const controller = new AbortController();

    async function loadPage(token: string): Promise<void> {
      try {
        const selectedVehicle = await getVehicleById(vehicleId, controller.signal);
        setVehicle(selectedVehicle);

        const savedSearch = loadReservationSearch();
        setSearch(resolveSavedSearch(savedSearch, selectedVehicle.location));

        const storedBookingId = window.localStorage.getItem(bookingStorageKey(vehicleId));
        if (storedBookingId) {
          try {
            const existingBooking = await getBooking(storedBookingId, token, controller.signal);
            if (existingBooking.vehicleId !== vehicleId) {
              throw new Error("Booking vehicle mismatch");
            }

            setBooking(existingBooking);
            const latestPayment = existingBooking.payments[0];
            if (latestPayment) {
              setPayment(await getPayment(latestPayment.id, token, controller.signal));
            }
          } catch {
            window.localStorage.removeItem(bookingStorageKey(vehicleId));
            setBooking(null);
            setPayment(null);
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setPageError(
            error instanceof Error ? error.message : "Unable to load the selected vehicle.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadPage(accessToken);
    return () => controller.abort();
  }, [vehicleId, accessToken, reloadKey]);

  const bookingId = booking?.id;
  const bookingStatus = booking?.status;

  useEffect(() => {
    if (
      !accessToken ||
      !bookingId ||
      (bookingStatus !== "PROCESSING" && bookingStatus !== "AWAITING_PAYMENT")
    ) {
      return;
    }

    const controller = new AbortController();
    const token = accessToken;
    const currentBookingId = bookingId;
    const intervalMs = bookingStatus === "PROCESSING" ? 2_000 : 5_000;
    const interval = window.setInterval(() => {
      getBooking(currentBookingId, token, controller.signal)
        .then((updatedBooking) => {
          if (!controller.signal.aborted) {
            setBooking(updatedBooking);
          }
        })
        .catch(() => undefined);
    }, intervalMs);

    return () => {
      window.clearInterval(interval);
      controller.abort();
    };
  }, [accessToken, bookingId, bookingStatus]);

  const paymentId = payment?.id;
  const paymentStatus = payment?.status;

  useEffect(() => {
    if (!accessToken || !bookingId || !paymentId || paymentStatus !== "PENDING") {
      return;
    }

    const controller = new AbortController();
    const token = accessToken;
    const currentBookingId = bookingId;
    const currentPaymentId = paymentId;
    let active = true;
    let timeoutId: number | undefined;

    async function pollPayment(): Promise<void> {
      try {
        const updatedPayment = await getPayment(currentPaymentId, token, controller.signal);
        if (!active) {
          return;
        }

        setPayment(updatedPayment);

        try {
          const updatedBooking = await getBooking(currentBookingId, token, controller.signal);
          if (active) {
            setBooking(updatedBooking);
          }
        } catch {
          // Keep the updated payment visible if the booking refresh fails.
        }
      } catch {
        // Polling errors are retried while the payment remains pending.
      } finally {
        if (active) {
          timeoutId = window.setTimeout(() => {
            void pollPayment();
          }, 3_000);
        }
      }
    }

    timeoutId = window.setTimeout(() => {
      void pollPayment();
    }, 3_000);

    return () => {
      active = false;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      controller.abort();
    };
  }, [accessToken, bookingId, paymentId, paymentStatus]);

  function updateSearch(patch: Partial<ReservationSearch>): void {
    const nextSearch = {
      ...search,
      ...patch,
      ...(vehicle ? { pickupLocation: vehicle.location } : {}),
    };
    setSearch(nextSearch);
    saveReservationSearch(nextSearch);
    setFormError(null);
  }

  async function submitReservation(): Promise<void> {
    if (!accessToken || !vehicle || submissionLock.current) {
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);
    setFormError(null);

    try {
      const availability = await getVehicleAvailability({
        vehicleId,
        startDate: search.pickupDate,
        endDate: search.returnDate,
      });

      if (!availability.available) {
        setFormError(availability.message ?? "The vehicle is unavailable for these dates.");
        return;
      }

      const createdBooking = await createBooking(
        {
          vehicleId,
          startDate: search.pickupDate,
          endDate: search.returnDate,
          pickupLocation: vehicle.location,
          pickupTime: search.pickupTime,
          returnTime: search.returnTime,
        },
        accessToken,
      );

      window.localStorage.setItem(bookingStorageKey(vehicleId), createdBooking.id);
      setBooking(createdBooking);
      setPayment(null);
      setPaymentStarted(false);
      setPaymentError(null);
      setSimulationError(null);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to submit the reservation request.",
      );
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }

  async function continueToPayment(): Promise<void> {
    setPaymentStarted(true);
    setPaymentError(null);
    setSimulationError(null);

    const latestPayment = booking?.payments[0];
    if (latestPayment && accessToken && !payment) {
      try {
        setPayment(await getPayment(latestPayment.id, accessToken));
      } catch (error) {
        setPaymentError(
          error instanceof Error ? error.message : "Unable to load payment information.",
        );
      }
    }
  }

  async function startPaymentAttempt(): Promise<void> {
    if (!booking || !accessToken || paymentAttemptLock.current) {
      return;
    }

    paymentAttemptLock.current = true;
    setIsPaying(true);
    setPaymentError(null);
    setSimulationError(null);

    const token = accessToken;
    const currentBookingId = booking.id;

    try {
      const idempotencyKey = crypto.randomUUID();
      const createdPayment = await createPayment(currentBookingId, token, idempotencyKey);
      setPayment(createdPayment);

      try {
        setBooking(await getBooking(currentBookingId, token));
      } catch {
        // Keep the created payment visible even if the booking refresh fails.
      }
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Unable to create the payment.");

      try {
        const refreshedBooking = await getBooking(currentBookingId, token);
        setBooking(refreshedBooking);
        const latestPayment = refreshedBooking.payments[0];
        if (latestPayment) {
          setPayment(await getPayment(latestPayment.id, token));
        }
      } catch {
        // Keep the original payment error when recovery information is unavailable.
      }
    } finally {
      paymentAttemptLock.current = false;
      setIsPaying(false);
    }
  }

  async function retryPayment(): Promise<void> {
    if (!booking || booking.status !== "AWAITING_PAYMENT") {
      return;
    }

    if (booking.expiresAt && new Date(booking.expiresAt).getTime() <= Date.now()) {
      return;
    }

    if (!payment || (payment.status !== "DECLINED" && payment.status !== "FAILED")) {
      return;
    }

    await startPaymentAttempt();
  }

  async function simulatePaymentAction(action: PaymentSimulationAction): Promise<void> {
    if (!booking || !payment || !accessToken || simulationLock.current) {
      return;
    }

    simulationLock.current = true;
    setSimulatingAction(action);
    setSimulationError(null);

    const token = accessToken;
    const currentBookingId = booking.id;
    const currentPaymentId = payment.id;

    try {
      const updatedPayment = await simulatePayment(currentPaymentId, action, token);
      setPayment(updatedPayment);

      if (action === "confirm" || action === "expire") {
        try {
          setBooking(await getBooking(currentBookingId, token));
        } catch (error) {
          setSimulationError(
            error instanceof Error ? error.message : "Unable to refresh the booking status.",
          );
        }
      } else {
        try {
          setBooking(await getBooking(currentBookingId, token));
        } catch {
          // Keep the simulated payment result when the booking refresh fails.
        }
      }
    } catch (error) {
      setSimulationError(
        error instanceof Error ? error.message : "Unable to simulate the payment action.",
      );
    } finally {
      simulationLock.current = false;
      setSimulatingAction(null);
    }
  }

  function resetBooking(): void {
    window.localStorage.removeItem(bookingStorageKey(vehicleId));
    setBooking(null);
    setPayment(null);
    setPaymentStarted(false);
    setPaymentError(null);
    setSimulationError(null);
    setFormError(null);

    if (vehicle) {
      const nextSearch = resolveSavedSearch(null, vehicle.location);
      setSearch(nextSearch);
      saveReservationSearch(nextSearch);
    }
  }

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="size-icon-lg animate-spin text-primary" aria-hidden="true" />
          <span className="sr-only">Loading vehicle</span>
        </main>
        <Footer />
      </div>
    );
  }

  if (!vehicle || pageError) {
    return (
      <div className="relative flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center px-6 pt-24 text-center">
          <h1 className="text-h3 font-bold text-white">Unable to load this vehicle</h1>
          <p className="mt-3 max-w-md text-small text-neutral">{pageError}</p>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => {
              setPageError(null);
              setIsLoading(true);
              setReloadKey((current) => current + 1);
            }}
          >
            Try again
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const currentStep = !booking
    ? 1
    : booking.status === "PROCESSING" ||
        booking.status === "CANCELLED" ||
        booking.status === "EXPIRED" ||
        booking.status === "REJECTED" ||
        (booking.status === "AWAITING_PAYMENT" && !paymentStarted)
      ? 2
      : 3;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <BookingHeader vehicle={vehicle} />

      <main className="relative isolate flex-1 overflow-hidden px-6 pb-20 sm:px-8 lg:px-12 xl:px-16">
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute -top-32 left-[-10%] size-[30rem] rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute right-[-8%] top-1/3 size-[26rem] rounded-full bg-info/10 blur-[120px]" />
          <div className="absolute bottom-[-12rem] left-1/3 size-[24rem] rounded-full bg-accent/5 blur-[120px]" />
        </div>
        <div className="relative mx-auto w-full max-w-[1500px]">
          <div className="glass-panel mt-8 rounded-2xl px-4 py-5 sm:px-8">
            <BookingStepper currentStep={currentStep} />
          </div>

          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div>
              {!booking ? (
                <BookingForm
                  search={search}
                  vehicleLocation={vehicle.location}
                  isSubmitting={isSubmitting}
                  error={formError}
                  onChange={updateSearch}
                  onSubmit={submitReservation}
                />
              ) : null}

              {booking?.status === "CONFIRMED" ? <BookingConfirmation booking={booking} /> : null}

              {booking &&
              (booking.status === "PROCESSING" ||
                booking.status === "CANCELLED" ||
                booking.status === "EXPIRED" ||
                booking.status === "REJECTED" ||
                (booking.status === "AWAITING_PAYMENT" && !paymentStarted)) ? (
                <BookingApproval
                  booking={booking}
                  onContinue={continueToPayment}
                  onReset={resetBooking}
                />
              ) : null}

              {booking?.status === "AWAITING_PAYMENT" && paymentStarted ? (
                <BookingPayment
                  booking={booking}
                  payment={payment}
                  isSubmitting={isPaying}
                  error={paymentError}
                  onCreatePayment={startPaymentAttempt}
                  onRetryPayment={retryPayment}
                  onSimulate={simulatePaymentAction}
                  simulatingAction={simulatingAction}
                  simulationError={simulationError}
                />
              ) : null}
            </div>

            <BookingSummary vehicle={vehicle} search={search} booking={booking} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
