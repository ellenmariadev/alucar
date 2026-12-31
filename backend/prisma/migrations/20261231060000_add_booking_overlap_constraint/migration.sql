-- Add exclusion constraint to prevent overlapping active bookings per vehicle
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "bookings"
ADD CONSTRAINT "bookings_vehicle_period_exclusion"
EXCLUDE USING gist (
  "vehicle_id" WITH =,
  tsrange("start_date", "end_date", '[)') WITH &&
)
WHERE (
  "status" IN (
    'PROCESSING'::"BookingStatus",
    'AWAITING_PAYMENT'::"BookingStatus",
    'CONFIRMED'::"BookingStatus"
  )
);
