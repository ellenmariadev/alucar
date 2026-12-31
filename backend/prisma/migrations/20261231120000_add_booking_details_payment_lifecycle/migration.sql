-- Add rejection booking status and expiration payment status
ALTER TYPE "BookingStatus" ADD VALUE 'REJECTED';
ALTER TYPE "PaymentStatus" ADD VALUE 'EXPIRED';

-- Add booking pickup, return and status explanation fields
ALTER TABLE "bookings"
ADD COLUMN "pickup_location" TEXT,
ADD COLUMN "pickup_time" TEXT,
ADD COLUMN "return_time" TEXT,
ADD COLUMN "status_reason" TEXT,
ADD COLUMN "daily_rate_snapshot" DECIMAL(12,2);

-- Add payment currency, Pix code and confirmation timestamp fields
ALTER TABLE "payments"
ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'BRL',
ADD COLUMN "pix_code" TEXT,
ADD COLUMN "confirmed_at" TIMESTAMP(3);
