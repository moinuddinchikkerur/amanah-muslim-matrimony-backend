import {
  BiodataStatus,
  Gender,
  OnboardingStatus,
  PaymentStatus,
  type Prisma,
  type VerificationStatus
} from "@prisma/client";
import { createAuditLog } from "../../audit/audit.service.js";
import { prisma } from "../../db/prisma.js";
import { env } from "../../config/env.js";
import { toProfileSummary } from "../../utils/privacy.js";
import { logger } from "../../utils/logger.js";
import { messageTemplateService } from "../messages/message-template.service.js";
import { whatsappService } from "../whatsapp/whatsapp.service.js";
import type { UpdatePreferenceInput } from "../preferences/preference.schema.js";
import { biodataDiskPath, generateBiodataImage } from "./biodata-image.service.js";
import type {
  CreateProfileInput,
  ProfileListQuery,
  UpdateBiodataInput,
  UpdatePaymentInput,
  UpdateProfileInput,
  UpdateProfileStatusInput
} from "./profile.schema.js";
import { promises as fs } from "node:fs";

export const profileSelect = {
  id: true,
  profileCode: true,
  gender: true,
  fullName: true,
  age: true,
  dateOfBirth: true,
  height: true,
  city: true,
  nativePlace: true,
  education: true,
  profession: true,
  incomeRange: true,
  maritalStatus: true,
  community: true,
  religiousPractice: true,
  familySummary: true,
  guardianPhone: true,
  candidatePhone: true,
  photoUrl: true,
  biodataUrl: true,
  verificationStatus: true,
  onboardingStatus: true,
  paymentStatus: true,
  paymentAmount: true,
  paymentScreenshotUrl: true,
  paidAt: true,
  biodataStatus: true,
  createdAt: true,
  updatedAt: true,
  preferences: true
} satisfies Prisma.ProfileSelect;

export const profilePreviewSelect = {
  profileCode: true,
  gender: true,
  age: true,
  city: true,
  education: true,
  profession: true,
  incomeRange: true,
  community: true,
  familySummary: true
} satisfies Prisma.ProfileSelect;

export type ProfileRecord = Prisma.ProfileGetPayload<{ select: typeof profileSelect }>;

const onboardingOrder: OnboardingStatus[] = [
  OnboardingStatus.FORM_SUBMITTED,
  OnboardingStatus.PAYMENT_PENDING,
  OnboardingStatus.PAYMENT_DONE,
  OnboardingStatus.BIODATA_DRAFTED,
  OnboardingStatus.BIODATA_APPROVED,
  OnboardingStatus.ACTIVE
];

function isBeyond(
  current: OnboardingStatus,
  candidate: OnboardingStatus
): boolean {
  return onboardingOrder.indexOf(current) > onboardingOrder.indexOf(candidate);
}

async function nextProfileCode(gender: Gender): Promise<string> {
  const prefix = gender === Gender.GROOM ? "G" : "B";
  const latest = await prisma.profile.findFirst({
    where: { gender, profileCode: { startsWith: `${prefix}-` } },
    orderBy: { profileCode: "desc" },
    select: { profileCode: true }
  });
  const lastNumber = Number(latest?.profileCode.split("-")[1] ?? 1000);
  return `${prefix}-${lastNumber + 1}`;
}

function summarize(profile: ProfileRecord) {
  const { photoUrl: _photoUrl, biodataUrl: _biodataUrl, preferences, ...base } = profile;
  return {
    ...toProfileSummary(base),
    preference: preferences
  };
}

async function assertEditableProfile(profileId: string) {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { id: true, onboardingStatus: true }
  });

  if (!profile) {
    return { ok: false as const, status: 404, message: "Profile not found" };
  }
  if (
    profile.onboardingStatus === OnboardingStatus.DELETED ||
    profile.onboardingStatus === OnboardingStatus.BLOCKED
  ) {
    return { ok: false as const, status: 400, message: "Profile is not editable" };
  }
  return { ok: true as const, profile };
}

export const profileService = {
  async createProfile(input: CreateProfileInput) {
    const { shareGeneratedBiodata, ...profileInput } = input;
    const profileCode = await nextProfileCode(input.gender);
    const profile = await prisma.profile.create({
      data: {
        profileCode,
        gender: profileInput.gender,
        fullName: profileInput.fullName,
        age: profileInput.age,
        dateOfBirth: profileInput.dateOfBirth,
        height: profileInput.height,
        city: profileInput.city,
        nativePlace: profileInput.nativePlace,
        education: profileInput.education,
        profession: profileInput.profession,
        incomeRange: profileInput.incomeRange,
        maritalStatus: profileInput.maritalStatus,
        community: profileInput.community,
        religiousPractice: profileInput.religiousPractice,
        familySummary: profileInput.familySummary,
        guardianPhone: profileInput.guardianPhone,
        candidatePhone: profileInput.candidatePhone,
        photoUrl: profileInput.photoUrl,
        biodataUrl: profileInput.biodataUrl,
        preferences: profileInput.preference ? { create: profileInput.preference } : undefined
      },
      select: profileSelect
    });

    let updatedProfile = profile;

    if (shareGeneratedBiodata) {
      const generated = await generateBiodataImage({
        id: profile.id,
        profileCode: profile.profileCode,
        gender: profile.gender,
        fullName: profile.fullName,
        age: profile.age,
        height: profile.height,
        city: profile.city,
        nativePlace: profile.nativePlace,
        education: profile.education,
        profession: profile.profession,
        incomeRange: profile.incomeRange,
        maritalStatus: profile.maritalStatus,
        community: profile.community,
        religiousPractice: profile.religiousPractice,
        familySummary: profile.familySummary,
        preferences: profile.preferences
      });

      updatedProfile = await prisma.profile.update({
        where: { id: profile.id },
        data: {
          biodataUrl: generated.publicPath,
          biodataStatus: generated.status
        },
        select: profileSelect
      });

      await createAuditLog({
        actorType: "system",
        action: "PROFILE_BIODATA_GENERATED",
        entityType: "Profile",
        entityId: profile.id,
        metadata: { biodataUrl: generated.publicPath }
      });

      const recipientPhone = updatedProfile.candidatePhone ?? updatedProfile.guardianPhone;
      try {
        const document = await fs.readFile(generated.filePath);
        const biodataCaption = (
          await messageTemplateService.getRenderedTemplate("BIODATA_SHARE_CAPTION", {
            fullName: updatedProfile.fullName
          })
        ).body;
        if (env.WHATSAPP_DELIVERY_MODE === "baileys") {
          await whatsappService.sendImageMessage({
            to: recipientPhone,
            profileId: updatedProfile.id,
            fileName: `${updatedProfile.profileCode}-biodata.png`,
            mimeType: "image/png",
            image: document,
            body: biodataCaption
          });
        } else {
          await prisma.whatsAppMessage.create({
            data: {
              profileId: updatedProfile.id,
              phone: recipientPhone,
              direction: "OUTBOUND",
              messageType: "BIODATA_SHARE",
              payload: {
                type: "image",
                fileName: `${updatedProfile.profileCode}-biodata.png`,
                mimeType: "image/png",
                biodataUrl: generated.publicPath
              },
              mockMessageText: `Mock biodata share to ${recipientPhone}: ${generated.publicPath}`,
              deliveryStatus: "MOCK_SENT"
            }
          });
        }
      } catch (error) {
        logger.error({ err: error, profileId: updatedProfile.id }, "failed to share generated biodata");
      }
    }

    await createAuditLog({
      actorType: "system",
      action: "PROFILE_CREATED",
      entityType: "Profile",
      entityId: profile.id,
      metadata: { profileCode: profile.profileCode }
    });

    return summarize(updatedProfile);
  },

  async listProfiles(query: ProfileListQuery) {
    const profiles = await prisma.profile.findMany({
      where: {
        gender: query.gender,
        city: query.city,
        onboardingStatus: query.onboardingStatus,
        verificationStatus: query.verificationStatus
      },
      orderBy: { createdAt: "desc" },
      select: profileSelect
    });
    return profiles.map(summarize);
  },

  async getProfile(profileId: string) {
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: profileSelect
    });
    return profile ? summarize(profile) : null;
  },

  async updateProfile(profileId: string, input: UpdateProfileInput) {
    const { preference, ...profileInput } = input;
    const profile = await prisma.profile.update({
      where: { id: profileId },
      data: {
        ...profileInput,
        preferences: preference
          ? {
              upsert: {
                create: preference as UpdatePreferenceInput,
                update: preference
              }
            }
          : undefined
      },
      select: profileSelect
    });

    await createAuditLog({
      actorType: "system",
      action: "PROFILE_UPDATED",
      entityType: "Profile",
      entityId: profileId,
      metadata: { fields: Object.keys(input) }
    });

    return summarize(profile);
  },

  async upsertPreferences(profileId: string, input: UpdatePreferenceInput) {
    const guard = await assertEditableProfile(profileId);
    if (!guard.ok) {
      return guard;
    }

    const preference = await prisma.preference.upsert({
      where: { profileId },
      create: { profileId, ...input },
      update: input
    });

    await createAuditLog({
      actorType: "system",
      action: "PREFERENCES_UPSERTED",
      entityType: "Profile",
      entityId: profileId,
      metadata: { preferenceId: preference.id }
    });

    return { ok: true as const, preference };
  },

  async updatePayment(profileId: string, input: UpdatePaymentInput) {
    const existing = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { onboardingStatus: true }
    });
    if (!existing) {
      return null;
    }

    const shouldAdvance =
      (input.paymentStatus === PaymentStatus.PAID ||
        input.paymentStatus === PaymentStatus.WAIVED) &&
      !isBeyond(existing.onboardingStatus, OnboardingStatus.PAYMENT_DONE);

    const profile = await prisma.profile.update({
      where: { id: profileId },
      data: {
        paymentStatus: input.paymentStatus,
        paymentAmount: input.paymentAmount,
        paymentScreenshotUrl: input.paymentScreenshotUrl,
        paidAt:
          input.paymentStatus === PaymentStatus.PAID
            ? input.paidAt ?? new Date()
            : input.paidAt,
        onboardingStatus: shouldAdvance ? OnboardingStatus.PAYMENT_DONE : undefined
      },
      select: profileSelect
    });

    await createAuditLog({
      actorType: "system",
      action: "PAYMENT_STATUS_UPDATED",
      entityType: "Profile",
      entityId: profileId,
      metadata: input
    });

    return summarize(profile);
  },

  async updateBiodata(profileId: string, input: UpdateBiodataInput) {
    const existing = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true }
    });
    if (!existing) {
      return null;
    }

    const onboardingStatus =
      input.biodataStatus === BiodataStatus.DRAFTED
        ? OnboardingStatus.BIODATA_DRAFTED
        : input.biodataStatus === BiodataStatus.APPROVED
          ? OnboardingStatus.BIODATA_APPROVED
          : undefined;

    const profile = await prisma.profile.update({
      where: { id: profileId },
      data: {
        biodataStatus: input.biodataStatus,
        biodataUrl: input.biodataUrl,
        onboardingStatus
      },
      select: profileSelect
    });

    await createAuditLog({
      actorType: "system",
      action: "BIODATA_STATUS_UPDATED",
      entityType: "Profile",
      entityId: profileId,
      metadata: input
    });

    return summarize(profile);
  },

  async activateProfile(profileId: string) {
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      include: { preferences: true }
    });
    if (!profile) {
      return { ok: false as const, status: 404, reasons: ["Profile not found"] };
    }

    const reasons: string[] = [];
    if (
      profile.paymentStatus !== PaymentStatus.PAID &&
      profile.paymentStatus !== PaymentStatus.WAIVED
    ) {
      reasons.push("paymentStatus must be PAID or WAIVED");
    }
    if (profile.biodataStatus !== BiodataStatus.APPROVED) {
      reasons.push("biodataStatus must be APPROVED");
    }
    if (!profile.preferences) {
      reasons.push("preference must exist");
    }
    if (!profile.guardianPhone) {
      reasons.push("guardianPhone is required");
    }

    if (reasons.length > 0) {
      return { ok: false as const, status: 400, reasons };
    }

    const updated = await prisma.profile.update({
      where: { id: profileId },
      data: { onboardingStatus: OnboardingStatus.ACTIVE },
      select: profileSelect
    });

    await createAuditLog({
      actorType: "system",
      action: "PROFILE_ACTIVATED",
      entityType: "Profile",
      entityId: profileId,
      metadata: {}
    });

    return { ok: true as const, profile: summarize(updated) };
  },

  async updateProfileStatus(profileId: string, input: UpdateProfileStatusInput) {
    const profile = await prisma.profile.update({
      where: { id: profileId },
      data: input,
      select: profileSelect
    });

    await createAuditLog({
      actorType: "system",
      action: "PROFILE_STATUS_UPDATED",
      entityType: "Profile",
      entityId: profileId,
      metadata: input
    });

    return summarize(profile);
  },

  async getBiodataImage(profileId: string) {
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { id: true, profileCode: true, fullName: true, biodataUrl: true }
    });
    if (!profile?.biodataUrl) {
      return null;
    }

    const filePath = biodataDiskPath(profile);
    try {
      const content = await fs.readFile(filePath);
      return { content, contentType: "image/png" as const };
    } catch {
      return null;
    }
  },

  profilePreviewSelect
};

export type ProfileFilters = {
  onboardingStatus?: OnboardingStatus;
  verificationStatus?: VerificationStatus;
};
