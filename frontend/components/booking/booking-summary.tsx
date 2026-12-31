/* eslint-disable @next/next/no-img-element -- Vehicle image hosts are defined dynamically by the API. */
import type { BookingDetails } from "@/lib/types/booking";
import type { Vehicle } from "@/lib/types/vehicle";
import type { ReservationSearch } from "@/lib/reservation-search";
import { formatBrl } from "@/lib/utils/currency";
import { getRentalDays } from "@/lib/validation/booking";

interface BookingSummaryProps {
  vehicle: Vehicle;
  search: ReservationSearch;
  booking: BookingDetails | null;
}

export function BookingSummary({ vehicle, search, booking }: BookingSummaryProps) {
  const estimatedDays = getRentalDays(search.pickupDate, search.returnDate);
  const totalDays = booking?.totalDays ?? estimatedDays;
  const totalAmount = booking?.totalAmount ?? Number(vehicle.dailyRate) * totalDays;
  const pickupLocation = booking?.pickupLocation ?? search.pickupLocation;
  const pickupTime = booking?.pickupTime ?? search.pickupTime;
  const returnTime = booking?.returnTime ?? search.returnTime;

  return (
    <aside className="glass-panel h-fit rounded-2xl p-5" aria-label="Booking summary">
      <h2 className="text-h5 font-bold text-white">Booking summary</h2>
      <img
        src={vehicle.imageUrl}
        alt=""
        className="mt-5 aspect-[16/9] w-full rounded-lg object-cover"
      />
      <h3 className="mt-4 text-body font-bold text-white">
        {vehicle.brand} {vehicle.model}
      </h3>
      <p className="mt-1 text-caption text-neutral">
        {vehicle.location} · {vehicle.year}
      </p>

      <dl className="mt-6 space-y-4 border-t border-white-20 pt-5 text-small">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-neutral">Pickup location</dt>
          <dd className="text-right font-medium text-white">{pickupLocation || "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-neutral">Pickup time</dt>
          <dd className="font-medium text-white">{pickupTime || "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-neutral">Return time</dt>
          <dd className="font-medium text-white">{returnTime || "—"}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-neutral">Daily rate</dt>
          <dd className="font-medium text-white">{formatBrl(vehicle.dailyRate)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-neutral">Duration</dt>
          <dd className="font-medium text-white">
            {totalDays} {totalDays === 1 ? "day" : "days"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-white-20 pt-4">
          <dt className="text-neutral">{booking ? "Total" : "Estimated total"}</dt>
          <dd className="text-h5 font-bold text-white">{formatBrl(totalAmount)}</dd>
        </div>
      </dl>
    </aside>
  );
}
