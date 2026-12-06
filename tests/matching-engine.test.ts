import { describe, expect, it } from "vitest";
import {
  scoreProfiles,
  type ProfileWithPreferences
} from "../src/modules/matches/matching-engine.js";

type ProfileOverrides = Partial<Omit<ProfileWithPreferences, "preferences">> & {
  preferences?: Partial<ProfileWithPreferences["preferences"]>;
};

function profile(overrides: ProfileOverrides = {}): ProfileWithPreferences {
  const { preferences, ...profileOverrides } = overrides;
  const basePreferences: ProfileWithPreferences["preferences"] = {
    preferredAgeMin: 24,
    preferredAgeMax: 32,
    preferredCities: ["Bengaluru"],
    preferredEducation: ["B.Tech"],
    preferredProfessions: ["Software Engineer"],
    minimumIncomeRange: "10-15L",
    preferredCommunities: ["Sunni"],
    religiousPreference: "Practicing",
    workingAfterMarriagePreference: "Open",
    relocationPreference: "Bengaluru",
    dealBreakers: []
  };

  return {
    id: "base",
    age: 29,
    city: "Bengaluru",
    education: "B.Tech",
    profession: "Software Engineer",
    incomeRange: "15-25L",
    maritalStatus: "Never Married",
    community: "Sunni",
    religiousPractice: "Practicing",
    ...profileOverrides,
    preferences: {
      ...basePreferences,
      ...preferences
    }
  };
}

describe("scoreProfiles", () => {
  it("returns a high viable score for a full match", () => {
    const result = scoreProfiles(profile({ id: "a" }), profile({ id: "b" }));
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.isMatchable).toBe(true);
  });

  it("scores a partial one-directional match between 40 and 70", () => {
    const a = profile({
      id: "a",
      preferences: {
        preferredCities: ["Chennai"],
        preferredEducation: ["MBA"],
        preferredProfessions: ["Teacher"],
        minimumIncomeRange: "25L+",
        preferredCommunities: ["Labbai"],
        religiousPreference: "Moderate",
        workingAfterMarriagePreference: "Not preferred",
        relocationPreference: "Chennai"
      }
    });
    const b = profile({ id: "b" });
    const result = scoreProfiles(a, b);
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.score).toBeLessThanOrEqual(70);
  });

  it("deducts age points when age preferences do not align", () => {
    const result = scoreProfiles(
      profile({ id: "a", preferences: { preferredAgeMin: 24, preferredAgeMax: 26 } }),
      profile({ id: "b", age: 34 })
    );
    expect(result.scoreBreakdown.age).toBe(7);
  });

  it("marks hard dealbreakers as non-viable with a reason", () => {
    const result = scoreProfiles(
      profile({ id: "a", preferences: { dealBreakers: ["community"] } }),
      profile({ id: "b", community: "Labbai" })
    );
    expect(result.isMatchable).toBe(false);
    expect(result.hardRejectReasons.join(" ")).toContain("community");
  });

  it("is pure and returns the same score for repeated calls", () => {
    const a = profile({ id: "a" });
    const b = profile({ id: "b" });
    expect(scoreProfiles(a, b).score).toBe(scoreProfiles(a, b).score);
  });

  it("never scores above 100 for a perfect match", () => {
    expect(scoreProfiles(profile({ id: "a" }), profile({ id: "b" })).score).toBe(100);
  });

  it("scores community mismatch both ways as zero", () => {
    const result = scoreProfiles(
      profile({ id: "a", community: "Sunni", preferences: { preferredCommunities: ["Sunni"] } }),
      profile({ id: "b", community: "Labbai", preferences: { preferredCommunities: ["Labbai"] } })
    );
    expect(result.scoreBreakdown.community).toBe(0);
  });
});
