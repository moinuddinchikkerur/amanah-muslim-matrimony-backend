import {
  BiodataStatus,
  Gender,
  OnboardingStatus,
  PaymentStatus
} from "@prisma/client";
import { prisma } from "../src/db/prisma.js";
import { matchService } from "../src/modules/matches/match.service.js";
import { ensureDefaultMessageTemplates } from "../src/modules/messages/message-template.service.js";

const baseProfile = {
  paymentStatus: PaymentStatus.PAID,
  paymentAmount: 500,
  paidAt: new Date(),
  biodataStatus: BiodataStatus.APPROVED,
  onboardingStatus: OnboardingStatus.ACTIVE,
  maritalStatus: "Never married",
  religiousPractice: "Practicing"
};

const flexible = {
  preferredCities: [],
  preferredEducation: [],
  preferredProfessions: [],
  preferredCommunities: [],
  religiousPreference: "Practicing",
  workingAfterMarriagePreference: "Flexible",
  relocationPreference: "Flexible",
  dealBreakers: []
};

async function main(): Promise<void> {
  await prisma.auditLog.deleteMany();
  await prisma.whatsAppMessage.deleteMany();
  await prisma.match.deleteMany();
  await prisma.preference.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.messageTemplate.deleteMany();
  await ensureDefaultMessageTemplates();

  const profiles = await Promise.all([
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "G-1001",
        gender: Gender.GROOM,
        fullName: "Ayaan Rahman",
        age: 29,
        city: "Bengaluru",
        nativePlace: "Mysuru",
        education: "B.E.",
        profession: "Software Engineer",
        incomeRange: "15-25L",
        community: "Sunni",
        familySummary: "Educated Muslim family settled in Bengaluru.",
        guardianPhone: "+919876541001",
        candidatePhone: "+919066633895",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 23,
            preferredAgeMax: 28,
            preferredCities: ["Bengaluru", "Hubli"],
            preferredEducation: ["B.E.", "B.Tech", "B.Sc"],
            preferredProfessions: ["Software Engineer", "Doctor", "Teacher"],
            minimumIncomeRange: "6-10L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "G-1002",
        gender: Gender.GROOM,
        fullName: "Sameer Ahmed",
        age: 31,
        city: "Chennai",
        education: "MBA",
        profession: "Business Analyst",
        incomeRange: "10-15L",
        community: "Labbai",
        familySummary: "Tamil Muslim business family.",
        guardianPhone: "+919876542002",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 25,
            preferredAgeMax: 30,
            preferredCities: ["Chennai"],
            preferredEducation: ["MBA", "B.Com"],
            preferredProfessions: ["Business Analyst", "Teacher"],
            minimumIncomeRange: "6-10L",
            preferredCommunities: ["Labbai"],
            dealBreakers: ["community"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "G-1003",
        gender: Gender.GROOM,
        fullName: "Faiz Mohammed",
        age: 34,
        city: "Hyderabad",
        education: "M.Tech",
        profession: "Data Architect",
        incomeRange: "25L+",
        community: "Sunni",
        familySummary: "Urdu-speaking family with roots in Kurnool.",
        guardianPhone: "+919876543003",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 27,
            preferredAgeMax: 33,
            preferredCities: ["Hyderabad", "Bengaluru"],
            preferredEducation: ["M.Tech", "B.Tech", "Doctor"],
            preferredProfessions: ["Software Engineer", "Doctor", "Data Architect"],
            minimumIncomeRange: "10-15L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "G-1004",
        gender: Gender.GROOM,
        fullName: "Irfan Shaikh",
        age: 27,
        city: "Hubli",
        education: "B.Sc",
        profession: "Teacher",
        incomeRange: "6-10L",
        community: "Sunni",
        familySummary: "Simple practicing family from Hubli.",
        guardianPhone: "+919876544004",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 22,
            preferredAgeMax: 26,
            preferredCities: ["Hubli", "Bengaluru"],
            preferredEducation: ["B.Sc", "B.E."],
            preferredProfessions: ["Teacher", "Software Engineer"],
            minimumIncomeRange: "3-6L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "G-1005",
        gender: Gender.GROOM,
        fullName: "Nadeem Khan",
        age: 36,
        city: "Mumbai",
        education: "B.Com",
        profession: "Entrepreneur",
        incomeRange: "25L+",
        community: "Sunni",
        familySummary: "Business family based in Mumbai.",
        guardianPhone: "+919876545005",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 28,
            preferredAgeMax: 34,
            preferredCities: ["Mumbai"],
            preferredEducation: ["B.Com", "MBA"],
            preferredProfessions: ["Entrepreneur"],
            minimumIncomeRange: "10-15L",
            preferredCommunities: ["Sunni"],
            dealBreakers: ["city"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "B-1001",
        gender: Gender.BRIDE,
        fullName: "Safa Fathima",
        age: 26,
        city: "Bengaluru",
        education: "B.E.",
        profession: "Software Engineer",
        incomeRange: "15-25L",
        community: "Sunni",
        familySummary: "Close-knit educated family settled in Bengaluru.",
        guardianPhone: "+919812341001",
        candidatePhone: "+919812341101",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 28,
            preferredAgeMax: 32,
            preferredCities: ["Bengaluru", "Hyderabad"],
            preferredEducation: ["B.E.", "B.Tech", "M.Tech"],
            preferredProfessions: ["Software Engineer", "Data Architect"],
            minimumIncomeRange: "15-25L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "B-1002",
        gender: Gender.BRIDE,
        fullName: "Nazeera Begum",
        age: 29,
        city: "Chennai",
        education: "MBA",
        profession: "Business Analyst",
        incomeRange: "10-15L",
        community: "Labbai",
        familySummary: "Traditional Tamil Muslim family.",
        guardianPhone: "+919812342002",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 30,
            preferredAgeMax: 34,
            preferredCities: ["Chennai"],
            preferredEducation: ["MBA", "B.Com"],
            preferredProfessions: ["Business Analyst", "Entrepreneur"],
            minimumIncomeRange: "10-15L",
            preferredCommunities: ["Labbai"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "B-1003",
        gender: Gender.BRIDE,
        fullName: "Maryam Sultana",
        age: 30,
        city: "Hyderabad",
        education: "Doctor",
        profession: "Doctor",
        incomeRange: "10-15L",
        community: "Sunni",
        familySummary: "Urdu-speaking medical family.",
        guardianPhone: "+919812343003",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 30,
            preferredAgeMax: 35,
            preferredCities: ["Hyderabad", "Bengaluru"],
            preferredEducation: ["M.Tech", "Doctor"],
            preferredProfessions: ["Doctor", "Data Architect"],
            minimumIncomeRange: "10-15L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "B-1004",
        gender: Gender.BRIDE,
        fullName: "Hiba Noor",
        age: 24,
        city: "Hubli",
        education: "B.Sc",
        profession: "Teacher",
        incomeRange: "3-6L",
        community: "Sunni",
        familySummary: "Practicing family from Hubli.",
        guardianPhone: "+919812344004",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 26,
            preferredAgeMax: 30,
            preferredCities: ["Hubli", "Bengaluru"],
            preferredEducation: ["B.Sc", "B.E."],
            preferredProfessions: ["Teacher", "Software Engineer"],
            minimumIncomeRange: "6-10L",
            preferredCommunities: ["Sunni"]
          }
        }
      }
    }),
    prisma.profile.create({
      data: {
        ...baseProfile,
        profileCode: "B-1005",
        gender: Gender.BRIDE,
        fullName: "Aisha Khan",
        age: 32,
        city: "Pune",
        education: "MBA",
        profession: "Product Manager",
        incomeRange: "15-25L",
        community: "Sunni",
        familySummary: "Professional family currently in Pune.",
        guardianPhone: "+919812345005",
        preferences: {
          create: {
            ...flexible,
            preferredAgeMin: 33,
            preferredAgeMax: 38,
            preferredCities: ["Pune", "Mumbai"],
            preferredEducation: ["MBA", "B.Com"],
            preferredProfessions: ["Entrepreneur", "Product Manager"],
            minimumIncomeRange: "15-25L",
            preferredCommunities: ["Sunni"],
            dealBreakers: ["city"]
          }
        }
      }
    })
  ]);

  for (const profile of profiles.filter((entry) => entry.gender === Gender.GROOM)) {
    await matchService.generateMatches({ profileId: profile.id });
  }

  const matchCount = await prisma.match.count();
  console.info(`Seed complete: created ${profiles.length} profiles and ${matchCount} matches.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
