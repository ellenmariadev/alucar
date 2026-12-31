/* eslint-disable @next/next/no-img-element -- Vehicle image hosts are defined dynamically by the API. */
import { ArrowRight } from "lucide-react";
import Link from "next/link";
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
    <article className="group min-w-0">
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-surface">
        <img
          src={vehicle.imageUrl}
          alt={`${vehicle.brand} ${vehicle.model}`}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <Link
          href={`/booking/${vehicle.id}`}
          aria-label={`Select ${vehicle.brand} ${vehicle.model}`}
          className="absolute inset-x-3 bottom-3 flex h-11 translate-y-0 items-center justify-center gap-2 rounded-full bg-primary text-caption font-bold text-primary-foreground opacity-100 transition-all hover:bg-primary-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-fine:translate-y-2 pointer-fine:opacity-0 pointer-fine:group-focus-within:translate-y-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:translate-y-0 pointer-fine:group-hover:opacity-100"
        >
          Select Car
          <ArrowRight className="size-icon-sm" aria-hidden="true" />
        </Link>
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
