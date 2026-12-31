"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  BookingDetails,
  BookingPayment as BookingPaymentAttempt,
  PaymentDetails,
  PaymentSimulationAction,
  PaymentStatus,
} from "@/lib/types/booking";
import { formatBrl } from "@/lib/utils/currency";

interface BookingPaymentProps {
  booking: BookingDetails;
  payment: PaymentDetails | null;
  isSubmitting: boolean;
  error: string | null;
  onCreatePayment: () => Promise<void>;
  onRetryPayment: () => Promise<void>;
  onSimulate: (action: PaymentSimulationAction) => Promise<void>;
  simulatingAction: PaymentSimulationAction | null;
  simulationError: string | null;
}

const expirationFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const attemptDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
});

const simulationEnabled = process.env.NEXT_PUBLIC_PAYMENT_SIMULATION_ENABLED === "true";

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PENDING: "Awaiting payment",
  APPROVED: "Approved",
  DECLINED: "Declined",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  EXPIRED: "Expired",
};

function paymentBadgeVariant(status: PaymentStatus): "primary" | "selected" | "outline" {
  if (status === "APPROVED") {
    return "primary";
  }

  if (status === "PENDING") {
    return "selected";
  }

  return "outline";
}

export function BookingPayment({
  booking,
  payment,
  isSubmitting,
  error,
  onCreatePayment,
  onRetryPayment,
  onSimulate,
  simulatingAction,
  simulationError,
}: BookingPaymentProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    const timeout = window.setTimeout(updateNow, 0);
    const interval = window.setInterval(updateNow, 1_000);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  const attempts = useMemo(() => {
    const byId = new Map<string, BookingPaymentAttempt>();

    for (const attempt of booking.payments) {
      byId.set(attempt.id, attempt);
    }

    if (payment) {
      byId.set(payment.id, {
        id: payment.id,
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        createdAt: payment.createdAt,
      });
    }

    return [...byId.values()].sort(
      (first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt),
    );
  }, [booking.payments, payment]);

  const isBookingExpired =
    booking.status === "EXPIRED" ||
    (booking.expiresAt !== null && now !== null && new Date(booking.expiresAt).getTime() <= now);
  const canRetryPayment =
    booking.status === "AWAITING_PAYMENT" &&
    !isBookingExpired &&
    (payment?.status === "DECLINED" || payment?.status === "FAILED");

  const checkout = payment?.checkout;
  const pixCode = checkout?.pixCode ?? null;
  const isIllustrativeCheckout = Boolean(checkout && (checkout.simulated || !checkout.payable));
  const showPaymentCode = payment?.status === "PENDING" && Boolean(pixCode);
  const showWaitingState = payment?.status === "PENDING" && !pixCode && !payment.resultUnknown;
  const showSimulationControls =
    simulationEnabled && payment?.status === "PENDING" && payment.checkout?.simulated === true;

  async function copyPixCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6" aria-labelledby="payment-title">
      <h2 id="payment-title" className="text-h4 font-bold text-white">
        Complete your payment
      </h2>
      <p className="mt-2 text-small text-neutral">
        Create a PIX payment and use the code returned by ALUCAR.
      </p>

      <dl className="mt-6 space-y-4 border-y border-white-20 py-5 text-small">
        <div className="flex justify-between gap-4">
          <dt className="text-neutral">Daily rate</dt>
          <dd className="text-white">{formatBrl(booking.dailyRate)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral">Rental duration</dt>
          <dd className="text-white">{booking.totalDays} days</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral">Payment method</dt>
          <dd className="text-white">PIX</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-white-20 pt-4">
          <dt className="text-neutral">Total to pay</dt>
          <dd className="text-h5 font-bold text-white">{formatBrl(booking.totalAmount)}</dd>
        </div>
      </dl>

      {booking.expiresAt ? (
        <p className="mt-4 text-caption text-neutral">
          Complete payment by {expirationFormatter.format(new Date(booking.expiresAt))}.
        </p>
      ) : null}

      {!payment ? (
        <Button
          size="lg"
          className="mt-6 w-full"
          isLoading={isSubmitting}
          onClick={onCreatePayment}
        >
          Generate PIX payment
        </Button>
      ) : (
        <div className="mt-6 rounded-xl border border-white-20 bg-black/20 p-4 text-center">
          <Badge variant={paymentBadgeVariant(payment.status)}>
            {paymentStatusLabels[payment.status]}
          </Badge>
          <p className="mt-3 text-small text-white">{payment.message}</p>

          {payment.resultUnknown ? (
            <div
              className="mt-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-left text-caption text-warning"
              role="alert"
            >
              We could not confirm the payment result with ALUCAR. Do not start another payment or
              retry now. Refresh or return later so we can reconcile the payment status.
            </div>
          ) : null}

          {showWaitingState ? (
            <div className="mt-5 flex flex-col items-center gap-3">
              <Loader2 className="size-icon-lg animate-spin text-primary" aria-hidden="true" />
              <p className="text-caption text-neutral">
                Preparing your payment details. We will keep checking the payment status with
                ALUCAR. If this takes too long, refresh the page to reconcile.
              </p>
            </div>
          ) : null}

          {showPaymentCode && pixCode ? (
            <div className="mt-5">
              <div className="mx-auto flex w-fit justify-center rounded-lg bg-white p-4">
                <QRCodeSVG
                  value={pixCode}
                  size={192}
                  level="M"
                  role="img"
                  aria-label={
                    isIllustrativeCheckout
                      ? "Illustrative sandbox PIX QR code"
                      : "PIX payment QR code"
                  }
                />
              </div>
              <p className="mt-3 text-caption text-neutral">
                {isIllustrativeCheckout
                  ? "Illustrative sandbox QR code. It is not payable and cannot be scanned with a banking app."
                  : "Scan this QR code with your banking app, or copy the PIX code below."}
              </p>

              <div className="mt-4 text-left">
                <label htmlFor="pix-code" className="text-caption font-medium text-white">
                  PIX copy and paste code
                </label>
                <textarea
                  id="pix-code"
                  value={pixCode}
                  readOnly
                  rows={4}
                  className="mt-2 w-full resize-none rounded-lg border border-white-20 bg-background p-3 text-caption text-neutral outline-none"
                />
                <Button
                  variant="outline"
                  className="mt-3 w-full"
                  leftIcon={copyState === "copied" ? <Check /> : <Copy />}
                  onClick={() => copyPixCode(pixCode)}
                >
                  {copyState === "copied" ? "Copied" : "Copy PIX code"}
                </Button>
                {copyState === "error" ? (
                  <p className="mt-2 text-caption text-error">
                    Unable to copy. Select the code manually.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {checkout?.warning ? (
            <p className="mt-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-caption text-warning">
              {checkout.warning}
            </p>
          ) : null}

          {canRetryPayment ? (
            <Button
              size="lg"
              className="mt-5 w-full"
              isLoading={isSubmitting}
              onClick={onRetryPayment}
            >
              Try payment again
            </Button>
          ) : null}

          {showSimulationControls ? (
            <div
              className="mt-5 rounded-xl border border-info/40 bg-info/10 p-4 text-left"
              aria-label="Sandbox payment simulation controls"
            >
              <p className="text-caption font-bold uppercase tracking-wider text-info">
                Demo controls — sandbox only
              </p>
              <p className="mt-2 text-caption text-neutral">
                Simulate a payment provider result for this sandbox payment. These controls are
                unavailable in production.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Button
                  size="sm"
                  className="flex-1"
                  isLoading={simulatingAction === "confirm"}
                  disabled={Boolean(simulatingAction)}
                  onClick={() => void onSimulate("confirm")}
                >
                  Simulate confirmation
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  isLoading={simulatingAction === "decline"}
                  disabled={Boolean(simulatingAction)}
                  onClick={() => void onSimulate("decline")}
                >
                  Simulate decline
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  isLoading={simulatingAction === "expire"}
                  disabled={Boolean(simulatingAction)}
                  onClick={() => void onSimulate("expire")}
                >
                  Simulate expiration
                </Button>
              </div>
              {simulationError ? (
                <p className="mt-3 text-caption text-error" role="alert">
                  {simulationError}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      {attempts.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-small font-bold text-white">Payment attempts ({attempts.length})</h3>
          <ul className="mt-3 space-y-2">
            {attempts.map((attempt) => (
              <li
                key={attempt.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white-20 bg-black/10 px-3 py-2 text-caption"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-white">{formatBrl(attempt.amount)}</span>
                  <span className="text-neutral">{attempt.method}</span>
                  <span className="text-neutral">#{attempt.id.slice(0, 8)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={paymentBadgeVariant(attempt.status)}>
                    {paymentStatusLabels[attempt.status]}
                  </Badge>
                  <time className="text-neutral" dateTime={attempt.createdAt}>
                    {attemptDateFormatter.format(new Date(attempt.createdAt))}
                  </time>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <div
          className="mt-5 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-small text-error"
          role="alert"
        >
          {error}
        </div>
      ) : null}
    </section>
  );
}
