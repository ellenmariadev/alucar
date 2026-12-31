/* eslint-disable @next/next/no-img-element -- Vehicle image hosts are defined dynamically by the API. */
import { Header } from "@/components/shared/header";
import type { Vehicle } from "@/lib/types/vehicle";
import { formatBrl } from "@/lib/utils/currency";

interface BookingHeaderProps {
  vehicle: Vehicle;
}

export function BookingHeader({ vehicle }: BookingHeaderProps) {
  return (
    <section
      className="relative h-[22rem] overflow-hidden sm:h-[25rem]"
      aria-labelledby="vehicle-name"
    >
      <img
        src={vehicle.imageUrl}
        alt={`${vehicle.brand} ${vehicle.model}`}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-t from-background via-black/30 to-black/20"
        aria-hidden="true"
      />
      <Header />

      <div className="relative z-10 mx-auto flex h-full max-w-[1500px] flex-col justify-end px-6 pb-10 pt-28 sm:px-8 lg:px-12 xl:px-16">
        <h1 id="vehicle-name" className="text-h1 font-bold text-white">
          {vehicle.brand} {vehicle.model}
        </h1>
        <p className="mt-2 text-small text-white/80">
          {vehicle.location} · {vehicle.brand} · {vehicle.year}
        </p>
        <p className="mt-5 flex items-baseline gap-2 text-white">
          <span className="text-caption text-white/60">Starting from</span>
          <span className="text-h3 font-bold">{formatBrl(vehicle.dailyRate)}</span>
          <span className="text-caption text-white/60">/ day</span>
        </p>
      </div>
    </section>
  );
}
