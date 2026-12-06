-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('GROOM', 'BRIDE');

-- CreateEnum
CREATE TYPE "ProfileStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'DELETED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PHONE_VERIFIED', 'REVIEWED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('CREATED', 'PREVIEW_SENT_TO_A', 'A_INTERESTED', 'A_REJECTED', 'PREVIEW_SENT_TO_B', 'B_INTERESTED', 'B_REJECTED', 'MUTUAL_INTEREST', 'ADMIN_REVIEW', 'ADMIN_APPROVED', 'CONTACT_SHARED', 'CLOSED');

-- CreateEnum
CREATE TYPE "ResponseType" AS ENUM ('INTERESTED', 'REJECTED', 'MORE_DETAILS');

-- CreateEnum
CREATE TYPE "AdminStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('PROFILE_PREVIEW', 'RESPONSE', 'FOLLOW_UP', 'ADMIN_NOTIFICATION', 'GENERIC');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('SYSTEM', 'ADMIN', 'USER');

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "profileCode" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "fullName" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "height" TEXT,
    "city" TEXT NOT NULL,
    "nativePlace" TEXT,
    "education" TEXT NOT NULL,
    "profession" TEXT NOT NULL,
    "incomeRange" TEXT,
    "maritalStatus" TEXT NOT NULL,
    "community" TEXT,
    "religiousPractice" TEXT,
    "familySummary" TEXT,
    "guardianPhone" TEXT NOT NULL,
    "candidatePhone" TEXT,
    "photoUrl" TEXT,
    "biodataUrl" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "status" "ProfileStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Preference" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "preferredAgeMin" INTEGER NOT NULL,
    "preferredAgeMax" INTEGER NOT NULL,
    "preferredCities" TEXT[],
    "preferredEducation" TEXT[],
    "preferredProfessions" TEXT[],
    "minimumIncomeRange" TEXT,
    "preferredCommunities" TEXT[],
    "religiousPreference" TEXT,
    "workingAfterMarriagePreference" TEXT,
    "relocationPreference" TEXT,
    "dealBreakers" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Preference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL,
    "profileAId" TEXT NOT NULL,
    "profileBId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "scoreBreakdown" JSONB NOT NULL,
    "status" "MatchStatus" NOT NULL DEFAULT 'CREATED',
    "profileAResponse" "ResponseType",
    "profileBResponse" "ResponseType",
    "adminStatus" "AdminStatus" NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhatsAppMessage" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "matchId" TEXT,
    "phone" TEXT NOT NULL,
    "direction" "Direction" NOT NULL,
    "messageType" "MessageType" NOT NULL,
    "templateName" TEXT,
    "payload" JSONB NOT NULL,
    "whatsappMessageId" TEXT,
    "deliveryStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WhatsAppMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorType" "ActorType" NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Profile_profileCode_key" ON "Profile"("profileCode");

-- CreateIndex
CREATE UNIQUE INDEX "Preference_profileId_key" ON "Preference"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "Match_profileAId_profileBId_key" ON "Match"("profileAId", "profileBId");

-- AddForeignKey
ALTER TABLE "Preference" ADD CONSTRAINT "Preference_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_profileAId_fkey" FOREIGN KEY ("profileAId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_profileBId_fkey" FOREIGN KEY ("profileBId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WhatsAppMessage" ADD CONSTRAINT "WhatsAppMessage_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
