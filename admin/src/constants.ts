import type { Preference } from "./types";

export const emptyPreference: Preference = {
  preferredAgeMin: 22,
  preferredAgeMax: 30,
  preferredCities: [],
  preferredEducation: [],
  preferredProfessions: [],
  minimumIncomeRange: "",
  preferredCommunities: [],
  religiousPreference: "Practicing",
  workingAfterMarriagePreference: "Flexible",
  relocationPreference: "Flexible",
  dealBreakers: []
};

export const initialProfileForm = {
  gender: "GROOM" as "GROOM" | "BRIDE",
  fullName: "",
  age: 27,
  height: "",
  city: "",
  nativePlace: "",
  education: "",
  profession: "",
  incomeRange: "15-25L",
  maritalStatus: "Never married",
  community: "Sunni",
  religiousPractice: "Practicing",
  familySummary: "",
  guardianPhone: "",
  candidatePhone: "",
  preference: emptyPreference
};

export type ProfileForm = typeof initialProfileForm;

export const sampleProfileJson = JSON.stringify(
  {
    gender: "GROOM",
    fullName: "Sample User",
    age: 27,
    height: "5'8",
    city: "Bengaluru",
    nativePlace: "Hubli",
    education: "B.E.",
    profession: "Software Engineer",
    incomeRange: "15-25L",
    maritalStatus: "Never married",
    community: "Sunni",
    religiousPractice: "Practicing",
    familySummary: "Educated Muslim family",
    guardianPhone: "+919876543210",
    candidatePhone: "+919066633895",
    preference: {
      preferredAgeMin: 22,
      preferredAgeMax: 26,
      preferredCities: ["Bengaluru", "Hubli"],
      preferredEducation: ["B.E.", "B.Tech", "B.Sc"],
      preferredProfessions: ["Software Engineer", "Doctor", "Teacher"],
      minimumIncomeRange: "6-10L",
      preferredCommunities: ["Sunni"],
      religiousPreference: "Practicing",
      workingAfterMarriagePreference: "Flexible",
      relocationPreference: "Flexible",
      dealBreakers: []
    }
  },
  null,
  2
);
