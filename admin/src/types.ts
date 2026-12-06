export type ApiEnvelope<T> = { success: true; data: T } | { error: ApiError };

export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

export type Preference = {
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

export type Profile = {
  id: string;
  profileCode: string;
  gender: "GROOM" | "BRIDE";
  fullName: string;
  age: number;
  height?: string | null;
  city: string;
  nativePlace?: string | null;
  education: string;
  profession: string;
  incomeRange?: string | null;
  maritalStatus: string;
  community?: string | null;
  religiousPractice?: string | null;
  familySummary?: string | null;
  guardianPhone: string;
  candidatePhone?: string | null;
  biodataUrl?: string | null;
  onboardingStatus: string;
  paymentStatus: string;
  biodataStatus: string;
  preference?: Preference | null;
};

export type AnonymousProfile = {
  profileCode: string;
  gender: string;
  age: number;
  city: string;
  education: string;
  profession: string;
  incomeRange?: string | null;
  community?: string | null;
  familySummary?: string | null;
};

export type AdminMatchProfile = AnonymousProfile & {
  id: string;
  fullName: string;
  guardianPhone: string;
  candidatePhone?: string | null;
};

export type Match = {
  matchId: string;
  profileAId: string;
  profileBId: string;
  score: number;
  level: string;
  status: string;
  profileAResponse?: string | null;
  profileBResponse?: string | null;
  adminStatus: string;
  profileA?: AdminMatchProfile;
  profileB?: AdminMatchProfile;
  createdAt: string;
};

export type AuditLog = {
  id: string;
  actorType: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: unknown;
  createdAt: string;
};

export type Toast = { kind: "success" | "error"; text: string };

export type WhatsAppStatus = {
  connected: boolean;
  connecting: boolean;
  responderEnabled: boolean;
  qr?: string;
  qrDataUrl?: string;
  userJid?: string;
  deliveryMode: "mock" | "baileys";
};

export type MessageTemplate = {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
};
