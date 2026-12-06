import {
  BiodataStatus,
  Gender,
  OnboardingStatus,
  PaymentStatus,
  VerificationStatus
} from "@prisma/client";
import { z } from "zod";

export const PreferenceInputSchema = z.object({
  preferredAgeMin: z.number().int().min(18),
  preferredAgeMax: z.number().int().min(18),
  preferredCities: z.array(z.string().min(1)).default([]),
  preferredEducation: z.array(z.string().min(1)).default([]),
  preferredProfessions: z.array(z.string().min(1)).default([]),
  minimumIncomeRange: z.string().optional(),
  preferredCommunities: z.array(z.string().min(1)).default([]),
  religiousPreference: z.string().optional(),
  workingAfterMarriagePreference: z.string().optional(),
  relocationPreference: z.string().optional(),
  dealBreakers: z.array(z.string().min(1)).default([])
});

export const CreateProfileSchema = z.object({
  gender: z.nativeEnum(Gender),
  fullName: z.string().min(1),
  age: z.number().int().min(18),
  dateOfBirth: z.coerce.date().optional(),
  height: z.string().optional(),
  city: z.string().min(1),
  nativePlace: z.string().optional(),
  education: z.string().min(1),
  profession: z.string().min(1),
  incomeRange: z.string().optional(),
  maritalStatus: z.string().min(1),
  community: z.string().optional(),
  religiousPractice: z.string().optional(),
  familySummary: z.string().optional(),
  guardianPhone: z.string().min(8),
  candidatePhone: z.string().optional(),
  // TODO: encrypt at rest using field-level encryption before production launch
  photoUrl: z.string().url().optional(),
  // TODO: encrypt at rest using field-level encryption before production launch
  biodataUrl: z.string().url().optional(),
  preference: PreferenceInputSchema.optional(),
  shareGeneratedBiodata: z.boolean().optional()
});

export const ProfileListQuerySchema = z.object({
  gender: z.nativeEnum(Gender).optional(),
  city: z.string().optional(),
  onboardingStatus: z.nativeEnum(OnboardingStatus).optional(),
  verificationStatus: z.nativeEnum(VerificationStatus).optional()
});

export const ProfileParamsSchema = z.object({
  profileId: z.string().uuid()
});

export const UpdateProfileSchema = CreateProfileSchema.omit({
  gender: true,
  guardianPhone: true,
  preference: true
})
  .partial()
  .extend({
    guardianPhone: z.string().min(8).optional(),
    preference: PreferenceInputSchema.partial().optional()
  });

export const UpdateProfileStatusSchema = z
  .object({
    onboardingStatus: z.nativeEnum(OnboardingStatus).optional(),
    verificationStatus: z.nativeEnum(VerificationStatus).optional()
  })
  .refine((value) => value.onboardingStatus !== undefined || value.verificationStatus !== undefined, {
    message: "onboardingStatus or verificationStatus is required"
  });

export const UpdatePaymentSchema = z.object({
  paymentStatus: z.nativeEnum(PaymentStatus),
  paymentAmount: z.number().int().positive().optional(),
  paymentScreenshotUrl: z.string().min(1).optional(),
  paidAt: z.coerce.date().optional()
});

export const UpdateBiodataSchema = z.object({
  biodataStatus: z.nativeEnum(BiodataStatus),
  biodataUrl: z.string().min(1).optional()
});

export type CreateProfileInput = z.infer<typeof CreateProfileSchema>;
export type ProfileListQuery = z.infer<typeof ProfileListQuerySchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type UpdateProfileStatusInput = z.infer<typeof UpdateProfileStatusSchema>;
export type UpdatePaymentInput = z.infer<typeof UpdatePaymentSchema>;
export type UpdateBiodataInput = z.infer<typeof UpdateBiodataSchema>;
