"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BookingDetails } from "@/lib/types/booking";
import { formatBrl } from "@/lib/utils/currency";

interface BookingApprovalProps {
  booking: BookingDetails;
  onContinue: () => void;
  onReset: () => void;
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.ceil(milliseconds / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function ProcessingTimer({
  createdAt,
  expectedAt,
}: {
  createdAt: string;
  expectedAt: string | null;
}) {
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

  const createdTime = Date.parse(createdAt);
  const expectedTime = expectedAt ? Date.parse(expectedAt) : Number.NaN;
  const hasValidDeadline = Number.isFinite(createdTime) && Number.isFinite(expectedTime);
  const remaining = hasValidDeadline && now !== null ? Math.max(0, expectedTime - now) : null;
  const totalWindow = hasValidDeadline ? Math.max(1, expectedTime - createdTime) : 1;
  const progress = remaining === null || !hasValidDeadline ? 100 : (remaining / totalWindow) * 100;
  const isOverdue = remaining === 0;

  return (
    <div
      className="mx-auto mt-5 w-full max-w-xs rounded-xl border border-white-20 bg-black/20 px-4 py-3"
      role="timer"
      aria-label="Automatic reservation review timer"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-caption text-neutral">
          <Loader2 className="size-icon-sm animate-spin text-primary" aria-hidden="true" />
          {isOverdue ? "Finishing review" : "Expected approval in"}
        </span>
        {!isOverdue ? (
          <span className="text-small font-bold tabular-nums text-white">
            {remaining === null ? "--:--" : formatCountdown(remaining)}
          </span>
        ) : null}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear"
          style={{ width: `${isOverdue ? 0 : Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}

export function BookingApproval({ booking, onContinue, onReset }: BookingApprovalProps) {
  const isProcessing = booking.status === "PROCESSING";
  const isAwaitingPayment = booking.status === "AWAITING_PAYMENT";
  const isRejected = booking.status === "REJECTED";
  const isExpired = booking.status === "EXPIRED";
  const Icon = isProcessing ? Clock3 : isAwaitingPayment ? CheckCircle2 : XCircle;
  const title = isProcessing
    ? "Processing reservation"
    : isAwaitingPayment
      ? "Reservation ready for payment"
      : isRejected
        ? "Reservation rejected"
        : isExpired
          ? "Reservation expired"
          : "Reservation cancelled";

  const description = isProcessing
    ? "We are automatically checking vehicle availability for your dates. Payment will become available as soon as processing completes."
    : isAwaitingPayment
      ? "Your reservation passed automatic review and is ready for payment. Complete payment before the deadline."
      : isRejected
        ? "Your reservation could not be approved automatically. Start a new reservation with different dates or another vehicle."
        : isExpired
          ? "The payment deadline for this reservation has passed. Start a new reservation to continue."
          : "This reservation was cancelled. You can start a new reservation at any time.";

  return (
    <section
      className="glass-panel rounded-2xl p-6 text-center sm:p-8"
      aria-labelledby="approval-title"
    >
      <Icon
        className={
          isAwaitingPayment
            ? "mx-auto size-icon-lg text-primary"
            : "mx-auto size-icon-lg text-neutral"
        }
        aria-hidden="true"
      />
      <h2 id="approval-title" className="mt-4 text-h4 font-bold text-white">
        {title}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-small text-neutral">{description}</p>

      {isProcessing ? (
        <ProcessingTimer createdAt={booking.createdAt} expectedAt={booking.processingExpectedAt} />
      ) : null}

      <Badge
        variant={isAwaitingPayment ? "primary" : isProcessing ? "selected" : "outline"}
        className="mt-5"
      >
        {isProcessing
          ? "Pending automatic review"
          : isAwaitingPayment
            ? "Approved"
            : isRejected
              ? "Rejected"
              : isExpired
                ? "Expired"
                : "Cancelled"}
      </Badge>

      {booking.statusReason ? (
        <p
          className="mx-auto mt-4 max-w-md rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-left text-small text-error"
          role="status"
        >
          {booking.statusReason}
        </p>
      ) : null}

      <dl className="mx-auto mt-6 max-w-sm space-y-3 border-y border-white-20 py-5 text-left text-small">
        <div className="flex justify-between gap-4">
          <dt className="text-neutral">Reservation</dt>
          <dd className="text-right font-medium text-white">
            {booking.vehicle.brand} {booking.vehicle.model}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral">Total</dt>
          <dd className="font-bold text-white">{formatBrl(booking.totalAmount)}</dd>
        </div>
      </dl>

      {isAwaitingPayment ? (
        <Button size="lg" className="mt-6 w-full" onClick={onContinue}>
          Continue to payment
        </Button>
      ) : null}
      {isRejected || isExpired || booking.status === "CANCELLED" ? (
        <Button variant="outline" size="lg" className="mt-6 w-full" onClick={onReset}>
          Start a new reservation
        </Button>
      ) : null}
    </section>
  );
}
