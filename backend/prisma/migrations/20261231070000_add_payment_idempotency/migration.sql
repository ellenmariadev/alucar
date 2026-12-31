-- Add internal idempotency key to prevent duplicate payment attempts
ALTER TABLE "payments" ADD COLUMN "idempotency_key" TEXT;

CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "payments"("idempotency_key");

-- Only one active pending payment per booking
CREATE UNIQUE INDEX "payments_booking_pending_key" ON "payments"("booking_id")
WHERE "status" = 'PENDING'::"PaymentStatus";
