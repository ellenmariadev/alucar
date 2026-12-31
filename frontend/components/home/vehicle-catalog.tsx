"use client";

import { CircleAlert, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { CatalogPagination } from "@/components/home/catalog-pagination";
import { ReservationSearchBar } from "@/components/home/reservation-search-bar";
import { VehicleCard } from "@/components/home/vehicle-card";
import { Button } from "@/components/ui/button";
import { getVehicles } from "@/lib/services/vehicle.service";
import type { VehicleList } from "@/lib/types/vehicle";

const PAGE_SIZE = 6;

function CatalogSkeleton() {
  return (
    <div className="grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <div key={index}>
          <div className="aspect-[16/10] animate-pulse rounded-lg bg-white/5" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-3/4 animate-pulse rounded bg-white/5" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-white/5" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-white/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function VehicleCatalog() {
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<VehicleList | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestKey, setRequestKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getVehicles(
      {
        page,
        limit: PAGE_SIZE,
        location: location || undefined,
      },
      controller.signal,
    )
      .then(setResult)
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setResult(null);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load the vehicle catalog. Please try again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, location, requestKey]);

  function handleReservationSearch(nextLocation: string): void {
    setPage(1);
    setIsLoading(true);
    setError(null);

    if (nextLocation === location) {
      setRequestKey((current) => current + 1);
    } else {
      setLocation(nextLocation);
    }
  }

  function handleResetFilters(): void {
    setPage(1);
    setIsLoading(true);
    setError(null);

    if (location === "") {
      setRequestKey((current) => current + 1);
    } else {
      setLocation("");
    }
  }

  function handlePageChange(nextPage: number): void {
    setPage(nextPage);
    setIsLoading(true);
    setError(null);
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function retryRequest(): void {
    setIsLoading(true);
    setError(null);
    setRequestKey((current) => current + 1);
  }

  return (
    <section
      id="catalog"
      className="min-h-[45vh] flex-1 scroll-mt-24 px-6 pb-20 sm:px-8 sm:pb-24 lg:px-12 lg:pb-32 xl:px-16"
      aria-labelledby="catalog-title"
    >
      <div className="mx-auto w-full max-w-[1500px]">
        <ReservationSearchBar
          isLoading={isLoading}
          onSearch={handleReservationSearch}
          onReset={handleResetFilters}
        />

        <p className="sr-only" role="status" aria-live="polite">
          {isLoading
            ? "Loading vehicles"
            : error
              ? error
              : result
                ? `${result.meta.total} vehicles found`
                : ""}
        </p>

        <div className="mt-8" aria-busy={isLoading}>
          {isLoading ? <CatalogSkeleton /> : null}

          {!isLoading && error ? (
            <div
              className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-error/40 bg-error/10 px-6 py-12 text-center"
              role="alert"
            >
              <CircleAlert className="size-icon-lg text-error" aria-hidden="true" />
              <h2 className="mt-4 text-h5 font-bold text-white">Unable to load vehicles</h2>
              <p className="mt-2 max-w-md text-small text-neutral">{error}</p>
              <Button variant="outline" className="mt-6" onClick={retryRequest}>
                Try again
              </Button>
            </div>
          ) : null}

          {!isLoading && !error && result?.data.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-white-20 bg-surface px-6 py-12 text-center">
              <SearchX className="size-icon-lg text-neutral" aria-hidden="true" />
              <h2 className="mt-4 text-h5 font-bold text-white">No vehicles found</h2>
              <p className="mt-2 max-w-md text-small text-neutral">
                Try another pick-up location to see more vehicles.
              </p>
            </div>
          ) : null}

          {!isLoading && !error && result && result.data.length > 0 ? (
            <>
              <div className="grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {result.data.map((vehicle) => (
                  <VehicleCard key={vehicle.id} vehicle={vehicle} />
                ))}
              </div>
              <CatalogPagination
                currentPage={result.meta.page}
                totalPages={result.meta.totalPages}
                onPageChange={handlePageChange}
              />
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
