import { emptyPreference, initialProfileForm, type ProfileForm } from "./constants";

export function splitCsv(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function joinList(value?: string[] | null): string {
  return value?.join(", ") ?? "";
}

export function buildProfilePayload(profileForm: ProfileForm) {
  return {
    ...profileForm,
    shareGeneratedBiodata: false,
    age: Number(profileForm.age),
    height: profileForm.height || undefined,
    nativePlace: profileForm.nativePlace || undefined,
    incomeRange: profileForm.incomeRange || undefined,
    community: profileForm.community || undefined,
    religiousPractice: profileForm.religiousPractice || undefined,
    familySummary: profileForm.familySummary || undefined,
    candidatePhone: profileForm.candidatePhone || undefined,
    preference: {
      ...profileForm.preference,
      minimumIncomeRange: profileForm.preference.minimumIncomeRange || undefined
    }
  };
}

export function profileFormFromJson(value: unknown): ProfileForm {
  if (typeof value !== "object" || value === null) {
    throw new Error("Profile JSON must be an object");
  }

  const profile = value as Partial<ProfileForm>;
  const preference = {
    ...emptyPreference,
    ...(typeof profile.preference === "object" && profile.preference !== null
      ? profile.preference
      : {})
  };

  return {
    ...initialProfileForm,
    ...profile,
    gender: profile.gender === "BRIDE" ? "BRIDE" : "GROOM",
    age: Number(profile.age ?? initialProfileForm.age),
    preference
  };
}
