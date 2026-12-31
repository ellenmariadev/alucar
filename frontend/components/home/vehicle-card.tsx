/* eslint-disable @next/next/no-img-element -- Vehicle image hosts are defined dynamically by the API. */
import type { Vehicle } from "@/lib/types/vehicle";

const dailyRateFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

interface VehicleCardProps {
  vehicle: Vehicle;
}

export function VehicleCard({ vehicle }: VehicleCardProps) {
  return (
    <article className="min-w-0">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-surface">
        <img
          src={vehicle.imageUrl}
          alt={`${vehicle.brand} ${vehicle.model}`}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>

      <div className="mt-3">
        <h3 className="text-body font-bold leading-tight text-white">
          {vehicle.year} {vehicle.brand} {vehicle.model}
        </h3>
        <p className="mt-1 text-caption text-neutral">{vehicle.location}</p>

        <p className="mt-4 flex items-baseline gap-1 text-white">
          <span className="text-caption text-neutral">from</span>
          <span className="text-body font-bold">
            {dailyRateFormatter.format(Number(vehicle.dailyRate))}
          </span>
          <span className="text-caption text-neutral">/ day</span>
        </p>
      </div>
    </article>
  );
}
