export const INCOME_RANKS: Record<string, number> = {
  "0-3l": 1,
  "3-6l": 2,
  "6-10l": 3,
  "10-15l": 4,
  "15-25l": 5,
  "25l+": 6
};

export type MatchLevel = "Strong" | "Good" | "Possible" | "Weak";

export type ProfileWithPreferences = {
  id: string;
  age: number;
  city: string;
  education: string;
  profession: string;
  incomeRange?: string | null;
  maritalStatus: string;
  community?: string | null;
  religiousPractice?: string | null;
  preferences: {
    preferredAgeMin: number;
    preferredAgeMax: number;
    preferredCities: string[];
    preferredEducation: string[];
    preferredProfessions: string[];
    minimumIncomeRange?: string | null;
    preferredCommunities: string[];
    religiousPreference?: string | null;
    workingAfterMarriagePreference?: string | null;
    relocationPreference?: string | null;
    dealBreakers: string[];
  };
};

export type ScoreBreakdown = {
  age: number;
  city: number;
  education: number;
  profession: number;
  income: number;
  community: number;
  religious: number;
  relocationOrWorking: number;
};

export type CompatibilityResult = {
  score: number;
  level: MatchLevel;
  scoreBreakdown: ScoreBreakdown;
  hardRejectReasons: string[];
  isMatchable: boolean;
};

function normalize(value?: string | null): string {
  return value?.trim().toLowerCase().replace(/\s+/g, "") ?? "";
}

function arrayAccepts(values: string[], value?: string | null): boolean {
  if (values.length === 0) {
    return true;
  }
  return values.map(normalize).includes(normalize(value));
}

function equalsIfSet(preference?: string | null, value?: string | null): boolean {
  return !preference || normalize(preference) === normalize(value);
}

function bidirectional(aAcceptsB: boolean, bAcceptsA: boolean, full: number): number {
  if (aAcceptsB && bAcceptsA) {
    return full;
  }
  if (aAcceptsB || bAcceptsA) {
    return Math.floor(full / 2);
  }
  return 0;
}

function incomeRank(value?: string | null): number | null {
  if (!value) {
    return null;
  }
  return INCOME_RANKS[normalize(value)] ?? null;
}

function incomeMeets(candidate?: string | null, minimum?: string | null): boolean {
  if (!minimum) {
    return true;
  }
  const candidateRank = incomeRank(candidate);
  const minimumRank = incomeRank(minimum);
  if (candidateRank === null || minimumRank === null) {
    return false;
  }
  return candidateRank >= minimumRank;
}

function levelForScore(score: number): MatchLevel {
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

function dealBreakerReasons(
  source: ProfileWithPreferences,
  target: ProfileWithPreferences
): string[] {
  const breakers = source.preferences.dealBreakers.map(normalize);
  const reasons: string[] = [];

  // MVP deal breakers are intentionally keyword-based and deterministic.
  if (breakers.includes("city") && normalize(source.city) !== normalize(target.city)) {
    reasons.push(`${source.id}: city mismatch`);
  }
  if (
    breakers.includes("community") &&
    normalize(source.community) !== normalize(target.community)
  ) {
    reasons.push(`${source.id}: community mismatch`);
  }
  if (
    breakers.includes("religious") &&
    normalize(source.religiousPractice) !== normalize(target.religiousPractice)
  ) {
    reasons.push(`${source.id}: religious mismatch`);
  }
  if (
    breakers.includes("income") &&
    !incomeMeets(target.incomeRange, source.preferences.minimumIncomeRange)
  ) {
    reasons.push(`${source.id}: income mismatch`);
  }

  return reasons;
}

export function calculateCompatibility(
  profileA: ProfileWithPreferences,
  preferenceA: ProfileWithPreferences["preferences"],
  profileB: ProfileWithPreferences,
  preferenceB: ProfileWithPreferences["preferences"]
): CompatibilityResult {
  const a = { ...profileA, preferences: preferenceA };
  const b = { ...profileB, preferences: preferenceB };

  const age = bidirectional(
    b.age >= a.preferences.preferredAgeMin && b.age <= a.preferences.preferredAgeMax,
    a.age >= b.preferences.preferredAgeMin && a.age <= b.preferences.preferredAgeMax,
    15
  );
  const city = bidirectional(
    arrayAccepts(a.preferences.preferredCities, b.city),
    arrayAccepts(b.preferences.preferredCities, a.city),
    15
  );
  const education = bidirectional(
    arrayAccepts(a.preferences.preferredEducation, b.education),
    arrayAccepts(b.preferences.preferredEducation, a.education),
    10
  );
  const profession = bidirectional(
    arrayAccepts(a.preferences.preferredProfessions, b.profession),
    arrayAccepts(b.preferences.preferredProfessions, a.profession),
    10
  );
  const income = bidirectional(
    incomeMeets(b.incomeRange, a.preferences.minimumIncomeRange),
    incomeMeets(a.incomeRange, b.preferences.minimumIncomeRange),
    10
  );
  const community = bidirectional(
    arrayAccepts(a.preferences.preferredCommunities, b.community),
    arrayAccepts(b.preferences.preferredCommunities, a.community),
    15
  );
  const religious = bidirectional(
    equalsIfSet(a.preferences.religiousPreference, b.religiousPractice),
    equalsIfSet(b.preferences.religiousPreference, a.religiousPractice),
    15
  );
  const relocationOrWorking = bidirectional(
    equalsIfSet(a.preferences.relocationPreference, b.preferences.relocationPreference) &&
      equalsIfSet(
        a.preferences.workingAfterMarriagePreference,
        b.preferences.workingAfterMarriagePreference
      ),
    equalsIfSet(b.preferences.relocationPreference, a.preferences.relocationPreference) &&
      equalsIfSet(
        b.preferences.workingAfterMarriagePreference,
        a.preferences.workingAfterMarriagePreference
      ),
    10
  );

  const scoreBreakdown = {
    age,
    city,
    education,
    profession,
    income,
    community,
    religious,
    relocationOrWorking
  };
  const score = Object.values(scoreBreakdown).reduce((total, value) => total + value, 0);
  const hardRejectReasons = [
    ...dealBreakerReasons(a, b),
    ...dealBreakerReasons(b, a)
  ];

  return {
    score,
    level: levelForScore(score),
    scoreBreakdown,
    hardRejectReasons,
    isMatchable: score >= 60 && hardRejectReasons.length === 0
  };
}

export function scoreProfiles(
  profileA: ProfileWithPreferences,
  profileB: ProfileWithPreferences
): CompatibilityResult {
  return calculateCompatibility(
    profileA,
    profileA.preferences,
    profileB,
    profileB.preferences
  );
}
