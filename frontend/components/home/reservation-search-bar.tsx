"use client";

import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { LocationCombobox } from "@/components/ui/location-combobox";
import { TimePicker } from "@/components/ui/time-picker";
import {
  loadReservationSearch,
  saveReservationSearch,
  type ReservationSearch,
} from "@/lib/reservation-search";
import { getVehicleLocations } from "@/lib/services/vehicle.service";

interface ReservationSearchBarProps {
  isLoading: boolean;
  onSearch: (location: string) => void;
  onReset: () => void;
}

const initialSearch: ReservationSearch = {
  pickupLocation: "",
  pickupDate: "",
  returnDate: "",
  pickupTime: "10:00",
  returnTime: "10:00",
};

function parseInputDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatInputDate(date: Date | undefined): string {
  if (!date) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ReservationSearchBar({ isLoading, onSearch, onReset }: ReservationSearchBarProps) {
  const [search, setSearch] = useState<ReservationSearch>(initialSearch);
  const [locations, setLocations] = useState<string[]>([]);
  const [isLocationsLoading, setIsLocationsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dateRange = {
    from: parseInputDate(search.pickupDate),
    to: parseInputDate(search.returnDate),
  };

  useEffect(() => {
    const controller = new AbortController();

    getVehicleLocations(controller.signal)
      .then((vehicleLocations) => {
        setLocations(vehicleLocations);
        setIsLocationsLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLocations([]);
          setIsLocationsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const savedSearch = loadReservationSearch();
    if (savedSearch) {
      // Hydrate the controlled pickers from the persisted reservation search.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearch(savedSearch);
    }
  }, []);

  function updateSearch(patch: Partial<ReservationSearch>): void {
    const nextSearch = { ...search, ...patch };
    setSearch(nextSearch);
    setError(null);
    saveReservationSearch(nextSearch);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const nextSearch = {
      ...search,
      pickupLocation: search.pickupLocation.trim().slice(0, 120),
    };
    const matchedLocation = locations.find(
      (location) =>
        location.toLocaleLowerCase("pt-BR") ===
        nextSearch.pickupLocation.toLocaleLowerCase("pt-BR"),
    );

    if (
      !nextSearch.pickupLocation ||
      !nextSearch.pickupDate ||
      !nextSearch.returnDate ||
      !nextSearch.pickupTime ||
      !nextSearch.returnTime
    ) {
      setError("Complete all reservation fields.");
      return;
    }

    if (locations.length > 0 && !matchedLocation) {
      setError("Select a pick-up location from the suggestions.");
      return;
    }

    if (matchedLocation) {
      nextSearch.pickupLocation = matchedLocation;
    }

    if (nextSearch.returnDate <= nextSearch.pickupDate) {
      setError("Return date must be after the pick-up date.");
      return;
    }

    setSearch(nextSearch);
    setError(null);
    saveReservationSearch(nextSearch);
    onSearch(nextSearch.pickupLocation);
  }

  function handleReset(): void {
    setSearch(initialSearch);
    setError(null);
    saveReservationSearch(initialSearch);
    onReset();
  }

  return (
    <form
      aria-label="Reservation details"
      autoComplete="off"
      className="rounded-2xl border border-white/5 bg-surface/60 p-3 sm:rounded-3xl sm:p-6"
      onSubmit={handleSubmit}
    >
      <div className="grid w-full max-w-full grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 min-w-0 xl:col-span-1">
          <span className="mb-2 block text-[0.625rem] font-medium uppercase tracking-wider text-neutral">
            Dates
          </span>
          <DateRangePicker
            value={dateRange}
            onChange={(range) =>
              updateSearch({
                pickupDate: formatInputDate(range?.from),
                returnDate: formatInputDate(range?.to),
              })
            }
          />
        </div>

        <TimePicker
          label="Pickup Time"
          value={search.pickupTime}
          onChange={(pickupTime) => updateSearch({ pickupTime })}
        />
        <TimePicker
          label="Return Time"
          value={search.returnTime}
          onChange={(returnTime) => updateSearch({ returnTime })}
        />
        <div className="col-span-2 min-w-0 xl:col-span-1">
          <LocationCombobox
            locations={locations}
            isLoading={isLocationsLoading}
            value={search.pickupLocation}
            onChange={(pickupLocation) => updateSearch({ pickupLocation })}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row">
        <Button
          type="submit"
          size="lg"
          isLoading={isLoading}
          className="h-12 w-full rounded-lg text-caption font-bold uppercase tracking-[0.2em] sm:flex-1"
        >
          Search fleet
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isLoading}
          className="h-12 w-full rounded-lg px-8 text-caption font-bold uppercase tracking-[0.2em] sm:w-auto"
          onClick={handleReset}
        >
          All vehicles
        </Button>
      </div>

      {error ? (
        <p className="mt-3 text-caption font-medium text-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="sr-only">
        Your dates and times are saved for the reservation. Availability is confirmed in the next
        step.
      </p>
    </form>
  );
}
