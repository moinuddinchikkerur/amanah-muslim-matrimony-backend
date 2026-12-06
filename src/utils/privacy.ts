import type { Match, Profile } from "@prisma/client";
import { maskPhone } from "./mask.js";

type ProfileLike = Pick<
  Profile,
  | "id"
  | "profileCode"
  | "gender"
  | "fullName"
  | "age"
  | "dateOfBirth"
  | "height"
  | "city"
  | "nativePlace"
  | "education"
  | "profession"
  | "incomeRange"
  | "maritalStatus"
  | "community"
  | "religiousPractice"
  | "familySummary"
  | "guardianPhone"
  | "candidatePhone"
  | "verificationStatus"
  | "onboardingStatus"
  | "paymentStatus"
  | "paymentAmount"
  | "paymentScreenshotUrl"
  | "paidAt"
  | "biodataStatus"
  | "createdAt"
  | "updatedAt"
>;

export function toProfileSummary(profile: ProfileLike) {
  return {
    id: profile.id,
    profileCode: profile.profileCode,
    gender: profile.gender,
    fullName: profile.fullName,
    age: profile.age,
    dateOfBirth: profile.dateOfBirth,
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
    guardianPhone: maskPhone(profile.guardianPhone),
    candidatePhone: profile.candidatePhone ? maskPhone(profile.candidatePhone) : null,
    verificationStatus: profile.verificationStatus,
    onboardingStatus: profile.onboardingStatus,
    paymentStatus: profile.paymentStatus,
    paymentAmount: profile.paymentAmount,
    paymentScreenshotUrl: profile.paymentScreenshotUrl,
    paidAt: profile.paidAt,
    biodataStatus: profile.biodataStatus,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt
  };
}

export function toAnonymousProfilePreview(
  profile: Pick<
    Profile,
    | "profileCode"
    | "gender"
    | "age"
    | "city"
    | "education"
    | "profession"
    | "incomeRange"
    | "community"
    | "familySummary"
  >
) {
  return {
    profileCode: profile.profileCode,
    gender: profile.gender,
    age: profile.age,
    city: profile.city,
    education: profile.education,
    profession: profile.profession,
    incomeRange: profile.incomeRange,
    community: profile.community,
    familySummary: profile.familySummary
  };
}

export function matchLevel(score: number): "Strong" | "Good" | "Possible" | "Weak" {
  if (score >= 80) {
    return "Strong";
  }
  if (score >= 70) {
    return "Good";
  }
  if (score >= 60) {
    return "Possible";
  }
  return "Weak";
}

export function toMatchSummary(
  match: Pick<
    Match,
    | "id"
    | "profileAId"
    | "profileBId"
    | "score"
    | "scoreBreakdown"
    | "hardRejectReasons"
    | "status"
    | "profileAResponse"
    | "profileBResponse"
    | "adminStatus"
    | "adminNotes"
    | "contactSharedAt"
    | "createdAt"
    | "updatedAt"
  >
) {
  return {
    matchId: match.id,
    profileAId: match.profileAId,
    profileBId: match.profileBId,
    score: match.score,
    level: matchLevel(match.score),
    scoreBreakdown: match.scoreBreakdown,
    hardRejectReasons: match.hardRejectReasons,
    status: match.status,
    profileAResponse: match.profileAResponse,
    profileBResponse: match.profileBResponse,
    adminStatus: match.adminStatus,
    adminNotes: match.adminNotes,
    contactSharedAt: match.contactSharedAt,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt
  };
}
