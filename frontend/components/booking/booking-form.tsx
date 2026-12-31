"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { LocationCombobox } from "@/components/ui/location-combobox";
import { TimePicker } from "@/components/ui/time-picker";
import type { ReservationSearch } from "@/lib/reservation-search";
import { validateBooking, type BookingFieldErrors } from "@/lib/validation/booking";

interface BookingFormProps {
  search: ReservationSearch;
  vehicleLocation: string;
  isSubmitting: boolean;
  error: string | null;
  onChange: (patch: Partial<ReservationSearch>) => void;
  onSubmit: () => Promise<void>;
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-caption text-error">{message}</p> : null;
}

export function BookingForm({
  search,
  vehicleLocation,
  isSubmitting,
  error,
  onChange,
  onSubmit,
}: BookingFormProps) {
  const [fieldErrors, setFieldErrors] = useState<BookingFieldErrors>({});
  const pickupDate = search.pickupDate ? new Date(`${search.pickupDate}T00:00:00`) : null;
  const minimumReturnDate = pickupDate
    ? new Date(pickupDate.getFullYear(), pickupDate.getMonth(), pickupDate.getDate() + 1)
    : undefined;
  const locations = vehicleLocation ? [vehicleLocation] : [];

  function updateField(patch: Partial<ReservationSearch>): void {
    setFieldErrors((current) => ({
      ...current,
      ...Object.fromEntries(Object.keys(patch).map((field) => [field, undefined])),
    }));
    onChange(patch);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const nextErrors = validateBooking({
      ...search,
      pickupLocation: vehicleLocation,
    });
    setFieldErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      return;
    }

    await onSubmit();
  }

  return (
    <section
      className="glass-panel rounded-2xl p-5 sm:p-6"
      aria-labelledby="reservation-form-title"
    >
      <h2 id="reservation-form-title" className="text-h4 font-bold text-white">
        Request a reservation
      </h2>
      <p className="mt-2 text-small text-neutral">
        Choose your pickup details to submit a reservation request.
      </p>

      <form className="mt-6" onSubmit={handleSubmit} noValidate>
        <div>
          <LocationCombobox
            locations={locations}
            isLoading={false}
            value={vehicleLocation}
            onChange={(pickupLocation) => updateField({ pickupLocation })}
          />
          <p className="mt-2 text-caption text-neutral">
            Pickup is available at the selected vehicle&apos;s location.
          </p>
          <FieldError message={fieldErrors.pickupLocation} />
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-caption font-medium text-white">Pickup date</span>
            <DatePicker
              value={search.pickupDate}
              onChange={(pickupDate) => updateField({ pickupDate })}
              hasError={Boolean(fieldErrors.pickupDate)}
            />
            <FieldError message={fieldErrors.pickupDate} />
          </div>
          <div>
            <span className="mb-2 block text-caption font-medium text-white">Return date</span>
            <DatePicker
              value={search.returnDate}
              onChange={(returnDate) => updateField({ returnDate })}
              minDate={minimumReturnDate}
              hasError={Boolean(fieldErrors.returnDate)}
            />
            <FieldError message={fieldErrors.returnDate} />
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <TimePicker
              label="Pickup time"
              value={search.pickupTime}
              onChange={(pickupTime) => updateField({ pickupTime })}
            />
            <FieldError message={fieldErrors.pickupTime} />
          </div>
          <div>
            <TimePicker
              label="Return time"
              value={search.returnTime}
              onChange={(returnTime) => updateField({ returnTime })}
            />
            <FieldError message={fieldErrors.returnTime} />
          </div>
        </div>

        {error ? (
          <div
            className="mt-5 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-small text-error"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <Button type="submit" size="lg" className="mt-6 w-full" isLoading={isSubmitting}>
          Request Reservation
        </Button>
        <p className="mt-3 text-center text-caption text-neutral">
          Your request is reviewed automatically. Payment becomes available after approval.
        </p>
      </form>
    </section>
  );
}
