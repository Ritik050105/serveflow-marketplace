CREATE TYPE "ContactChannel" AS ENUM ('CALL', 'WHATSAPP', 'SMS');
CREATE TYPE "TicketPriority" AS ENUM ('STANDARD', 'URGENT', 'EMERGENCY');
ALTER TABLE "Booking"
  ADD COLUMN "landmark" TEXT,
  ADD COLUMN "contactPhone" TEXT,
  ADD COLUMN "alternatePhone" TEXT,
  ADD COLUMN "preferredContact" "ContactChannel" NOT NULL DEFAULT 'CALL',
  ADD COLUMN "slaPriority" "TicketPriority" NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN "slaDueAt" TIMESTAMP(3),
  ADD COLUMN "resolvedAt" TIMESTAMP(3);
CREATE INDEX "Booking_slaDueAt_status_idx" ON "Booking"("slaDueAt", "status");
