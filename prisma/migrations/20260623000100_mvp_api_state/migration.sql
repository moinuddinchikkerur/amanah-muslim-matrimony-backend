-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('FORM_SUBMITTED', 'PAYMENT_PENDING', 'PAYMENT_DONE', 'BIODATA_DRAFTED', 'BIODATA_APPROVED', 'ACTIVE', 'INACTIVE', 'DELETED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID', 'WAIVED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "BiodataStatus" AS ENUM ('NOT_CREATED', 'DRAFTED', 'SENT_FOR_REVIEW', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Profile"
  ADD COLUMN "onboardingStatus" "OnboardingStatus" NOT NULL DEFAULT 'FORM_SUBMITTED',
  ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
  ADD COLUMN "paymentAmount" INTEGER,
  ADD COLUMN "paymentScreenshotUrl" TEXT,
  ADD COLUMN "paidAt" TIMESTAMP(3),
  ADD COLUMN "biodataStatus" "BiodataStatus" NOT NULL DEFAULT 'NOT_CREATED';

UPDATE "Profile"
SET "onboardingStatus" = CASE "status"::text
  WHEN 'ACTIVE' THEN 'ACTIVE'::"OnboardingStatus"
  WHEN 'INACTIVE' THEN 'INACTIVE'::"OnboardingStatus"
  WHEN 'DELETED' THEN 'DELETED'::"OnboardingStatus"
  WHEN 'BLOCKED' THEN 'BLOCKED'::"OnboardingStatus"
  ELSE 'FORM_SUBMITTED'::"OnboardingStatus"
END;

ALTER TABLE "Profile" DROP COLUMN "status";

-- AlterTable
ALTER TABLE "Match"
  ADD COLUMN "hardRejectReasons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "contactSharedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "WhatsAppMessage"
  ADD COLUMN "mockMessageText" TEXT,
  ALTER COLUMN "messageType" TYPE TEXT USING "messageType"::text;

-- AlterTable
ALTER TABLE "AuditLog"
  ALTER COLUMN "actorType" TYPE TEXT USING lower("actorType"::text),
  ALTER COLUMN "metadata" DROP NOT NULL;

-- Drop old enums after columns no longer depend on them.
DROP TYPE "ProfileStatus";
DROP TYPE "MessageType";
DROP TYPE "ActorType";
