import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { BookingDetails } from "@/lib/types/booking";
import { formatBrl } from "@/lib/utils/currency";

interface BookingConfirmationProps {
  booking: BookingDetails;
}

export function BookingConfirmation({ booking }: BookingConfirmationProps) {
  return (
    <section
      className="glass-panel rounded-2xl border-primary/40 p-6 text-center sm:p-10"
      aria-labelledby="confirmation-title"
    >
      <CheckCircle2 className="mx-auto size-12 text-primary" aria-hidden="true" />
      <h2 id="confirmation-title" className="mt-5 text-h3 font-bold text-white">
        Reservation confirmed!
      </h2>
      <p className="mx-auto mt-3 max-w-md text-small text-neutral">
        Your payment has been confirmed and your reservation is complete.
      </p>
      <p className="mt-5 text-body font-bold text-white">
        {booking.vehicle.brand} {booking.vehicle.model} · {booking.totalDays} days ·{" "}
        {formatBrl(booking.totalAmount)}
      </p>
      <Link
        href="/my-rents"
        className={buttonVariants({ variant: "primary", size: "lg" }) + " mt-8 w-full"}
      >
        View My Reservations
      </Link>
    </section>
  );
}
