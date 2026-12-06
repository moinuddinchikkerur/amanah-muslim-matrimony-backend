import {
  AdminStatus,
  Direction,
  Gender,
  MatchStatus,
  OnboardingStatus,
  ResponseType,
  type Prisma
} from "@prisma/client";
import { createAuditLog } from "../../audit/audit.service.js";
import { env } from "../../config/env.js";
import { prisma } from "../../db/prisma.js";
import { messageTemplateService } from "../messages/message-template.service.js";
import {
  matchLevel,
  toAnonymousProfilePreview,
  toMatchSummary
} from "../../utils/privacy.js";
import { whatsappService } from "../whatsapp/whatsapp.service.js";
import {
  calculateCompatibility,
  type ProfileWithPreferences
} from "./matching-engine.js";
import type {
  AdminNotesInput,
  GenerateMatchesInput,
  MatchListQuery,
  MockReplyInput,
  RespondInput,
  SendPreviewInput
} from "./match.schema.js";

const profileForMatchingSelect = {
  id: true,
  gender: true,
  age: true,
  city: true,
  education: true,
  profession: true,
  incomeRange: true,
  maritalStatus: true,
  community: true,
  religiousPractice: true,
  preferences: true
} satisfies Prisma.ProfileSelect;

const matchInclude = {
  profileA: true,
  profileB: true
} satisfies Prisma.MatchInclude;

type MatchingProfile = Prisma.ProfileGetPayload<{
  select: typeof profileForMatchingSelect;
}>;

function toScoringProfile(profile: MatchingProfile): ProfileWithPreferences | null {
  if (!profile.preferences) {
    return null;
  }
  return {
    id: profile.id,
    age: profile.age,
    city: profile.city,
    education: profile.education,
    profession: profile.profession,
    incomeRange: profile.incomeRange,
    maritalStatus: profile.maritalStatus,
    community: profile.community,
    religiousPractice: profile.religiousPractice,
    preferences: profile.preferences
  };
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

function mapReply(message: string): ResponseType | null {
  const normalized = message.trim().toLowerCase();
  if (["1", "interested", "yes"].includes(normalized)) {
    return ResponseType.INTERESTED;
  }
  if (["2", "not interested", "no"].includes(normalized)) {
    return ResponseType.REJECTED;
  }
  if (["3", "more details", "details"].includes(normalized)) {
    return ResponseType.MORE_DETAILS;
  }
  return null;
}

function responseStatus(
  side: "A" | "B",
  response: ResponseType,
  nextA: ResponseType | null,
  nextB: ResponseType | null
): MatchStatus {
  if (response === ResponseType.REJECTED) {
    return side === "A" ? MatchStatus.A_REJECTED : MatchStatus.B_REJECTED;
  }
  if (nextA === ResponseType.INTERESTED && nextB === ResponseType.INTERESTED) {
    return MatchStatus.MUTUAL_INTEREST;
  }
  if (response === ResponseType.MORE_DETAILS) {
    return side === "A" ? MatchStatus.PREVIEW_SENT_TO_A : MatchStatus.PREVIEW_SENT_TO_B;
  }
  return side === "A" ? MatchStatus.A_INTERESTED : MatchStatus.B_INTERESTED;
}

async function buildPreviewMessage(input: {
  candidate: {
    profileCode: string;
    age: number;
    city: string;
    education: string;
    profession: string;
    familySummary?: string | null;
  };
  score: number;
}) {
  const template = await messageTemplateService.getRenderedTemplate("PROFILE_PREVIEW", {
    candidateProfileCode: input.candidate.profileCode,
    candidateAge: input.candidate.age,
    candidateCity: input.candidate.city,
    candidateEducation: input.candidate.education,
    candidateProfession: input.candidate.profession,
    candidateFamilySummary: input.candidate.familySummary ?? "Available on request",
    matchLevel: matchLevel(input.score)
  });
  return template.body;
}

async function createInboundMessage(input: {
  profileId: string;
  matchId: string;
  phone: string;
  response: ResponseType;
  rawMessage?: string;
}) {
  await prisma.whatsAppMessage.create({
    data: {
      profileId: input.profileId,
      matchId: input.matchId,
      phone: input.phone,
      direction: Direction.INBOUND,
      messageType: "MATCH_RESPONSE",
      payload: {
        response: input.response,
        rawMessage: input.rawMessage
      }
    }
  });
}

async function sendApprovedOutbound(input: {
  profileId: string;
  matchId: string;
  phone: string;
  messageType: string;
  message: string;
  payload: Prisma.InputJsonObject;
}) {
  if (env.WHATSAPP_DELIVERY_MODE === "baileys") {
    const result = await whatsappService.sendTextMessage({
      to: input.phone,
      profileId: input.profileId,
      matchId: input.matchId,
      messageType: input.messageType,
      body: input.message
    });
    return {
      mode: "baileys" as const,
      sent: true,
      messageId: result.messageId,
      whatsappMessageId: result.whatsappMessageId,
      deliveryStatus: result.deliveryStatus
    };
  }

  console.log(`Mock WhatsApp to ${input.phone}\n${input.message}`);
  const record = await prisma.whatsAppMessage.create({
    data: {
      profileId: input.profileId,
      matchId: input.matchId,
      phone: input.phone,
      direction: Direction.OUTBOUND,
      messageType: input.messageType,
      payload: input.payload,
      mockMessageText: input.message,
      deliveryStatus: "MOCK_SENT"
    },
    select: { id: true }
  });

  return {
    mode: "mock" as const,
    sent: true,
    messageId: record.id,
    deliveryStatus: "MOCK_SENT"
  };
}

export const matchService = {
  async generateMatches(input: GenerateMatchesInput) {
    const profile = await prisma.profile.findUnique({
      where: { id: input.profileId },
      select: profileForMatchingSelect
    });
    if (!profile) {
      return { ok: false as const, status: 404, message: "Profile not found" };
    }

    const scoringProfile = toScoringProfile(profile);
    if (!scoringProfile) {
      return { ok: false as const, status: 400, message: "Profile preference is required" };
    }

    const active = await prisma.profile.findUnique({
      where: { id: input.profileId },
      select: { onboardingStatus: true }
    });
    if (active?.onboardingStatus !== OnboardingStatus.ACTIVE) {
      return { ok: false as const, status: 400, message: "Profile must be ACTIVE" };
    }

    await createAuditLog({
      actorType: "system",
      action: "MATCH_GENERATION_STARTED",
      entityType: "Profile",
      entityId: input.profileId,
      metadata: {}
    });

    const candidates = await prisma.profile.findMany({
      where: {
        id: { not: input.profileId },
        gender: profile.gender === Gender.GROOM ? Gender.BRIDE : Gender.GROOM,
        onboardingStatus: OnboardingStatus.ACTIVE,
        preferences: { isNot: null }
      },
      select: profileForMatchingSelect
    });

    let generated = 0;
    let skippedDuplicates = 0;
    let rejectedByScore = 0;
    let rejectedByDealBreakers = 0;
    const matches = [];

    for (const candidate of candidates) {
      const candidateScoring = toScoringProfile(candidate);
      if (!candidateScoring) {
        continue;
      }

      const groom = profile.gender === Gender.GROOM ? profile : candidate;
      const bride = profile.gender === Gender.BRIDE ? profile : candidate;
      const groomScoring =
        profile.gender === Gender.GROOM ? scoringProfile : candidateScoring;
      const brideScoring =
        profile.gender === Gender.BRIDE ? scoringProfile : candidateScoring;

      const existing = await prisma.match.findUnique({
        where: {
          profileAId_profileBId: {
            profileAId: groom.id,
            profileBId: bride.id
          }
        },
        select: { id: true }
      });
      if (existing) {
        skippedDuplicates += 1;
        continue;
      }

      const result = calculateCompatibility(
        groomScoring,
        groomScoring.preferences,
        brideScoring,
        brideScoring.preferences
      );
      if (result.hardRejectReasons.length > 0) {
        rejectedByDealBreakers += 1;
        continue;
      }
      if (result.score < 60) {
        rejectedByScore += 1;
        continue;
      }

      const match = await prisma.match.create({
        data: {
          profileAId: groom.id,
          profileBId: bride.id,
          score: result.score,
          scoreBreakdown: result.scoreBreakdown as unknown as Prisma.InputJsonObject,
          hardRejectReasons: result.hardRejectReasons
        }
      });
      generated += 1;
      matches.push({
        matchId: match.id,
        profileAId: match.profileAId,
        profileBId: match.profileBId,
        score: match.score,
        level: result.level,
        scoreBreakdown: result.scoreBreakdown
      });

      await createAuditLog({
        actorType: "system",
        action: "MATCH_CREATED",
        entityType: "Match",
        entityId: match.id,
        metadata: { score: match.score }
      });
    }

    await createAuditLog({
      actorType: "system",
      action: "MATCH_GENERATION_COMPLETED",
      entityType: "Profile",
      entityId: input.profileId,
      metadata: { generated, skippedDuplicates, rejectedByScore, rejectedByDealBreakers }
    });

    return {
      ok: true as const,
      result: {
        profileId: input.profileId,
        generated,
        skippedDuplicates,
        rejectedByScore,
        rejectedByDealBreakers,
        matches
      }
    };
  },

  async generateMatchesForNewProfiles(): Promise<void> {
    const activeProfiles = await prisma.profile.findMany({
      where: { onboardingStatus: OnboardingStatus.ACTIVE },
      select: { id: true }
    });
    for (const profile of activeProfiles) {
      await this.generateMatches({ profileId: profile.id });
    }
  },

  async sendWeeklyPreviews(): Promise<void> {},

  async sendFollowUps(): Promise<void> {},

  async listMatches(query: MatchListQuery) {
    const matches = await prisma.match.findMany({
      where: {
        status: query.status,
        score: query.minScore ? { gte: query.minScore } : undefined
      },
      take: query.limit,
      orderBy: { createdAt: "desc" },
      include: matchInclude
    });
    return matches.map((match) => ({
      ...toMatchSummary(match),
      profileA: toAnonymousProfilePreview(match.profileA),
      profileB: toAnonymousProfilePreview(match.profileB)
    }));
  },

  async listMatchesForProfile(profileId: string, query: MatchListQuery) {
    const matches = await prisma.match.findMany({
      where: {
        OR: [{ profileAId: profileId }, { profileBId: profileId }],
        status: query.status,
        score: query.minScore ? { gte: query.minScore } : undefined
      },
      take: query.limit,
      orderBy: { createdAt: "desc" },
      include: matchInclude
    });

    return matches.map((match) => {
      const isA = match.profileAId === profileId;
      const other = isA ? match.profileB : match.profileA;
      return {
        matchId: match.id,
        score: match.score,
        level: matchLevel(match.score),
        status: match.status,
        userResponse: isA ? match.profileAResponse : match.profileBResponse,
        otherProfilePreview: toAnonymousProfilePreview(other),
        createdAt: match.createdAt
      };
    });
  },

  async getMatch(matchId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });
    if (!match) {
      return null;
    }
    return {
      ...toMatchSummary(match),
      profileA: toAnonymousProfilePreview(match.profileA),
      profileB: toAnonymousProfilePreview(match.profileB)
    };
  },

  async preparePreview(matchId: string, input: SendPreviewInput) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });
    if (!match) {
      return null;
    }

    const recipient = input.recipient === "A" ? match.profileA : match.profileB;
    const candidate = input.recipient === "A" ? match.profileB : match.profileA;
    const message = await buildPreviewMessage({ candidate, score: match.score });
    const phone = recipient.candidatePhone ?? recipient.guardianPhone;

    const whatsappMessage = await prisma.whatsAppMessage.create({
      data: {
        profileId: recipient.id,
        matchId: match.id,
        phone,
        direction: Direction.OUTBOUND,
        messageType: "PROFILE_PREVIEW",
        payload: {
          recipient: input.recipient,
          candidatePreview: toAnonymousProfilePreview(candidate),
          pendingAdminApproval: true
        },
        mockMessageText: message,
        deliveryStatus: "PENDING_ADMIN_APPROVAL"
      }
    });

    await createAuditLog({
      actorType: "system",
      action: "PROFILE_PREVIEW_PREPARED",
      entityType: "Match",
      entityId: match.id,
      metadata: { recipient: input.recipient, whatsappMessageId: whatsappMessage.id }
    });

    return {
      sent: false,
      mock: true,
      requiresAdminApproval: true,
      whatsappMessageId: whatsappMessage.id,
      message
    };
  },

  async approveAndSendPreview(matchId: string, input: SendPreviewInput) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });
    if (!match) {
      return null;
    }
    const recipient = input.recipient === "A" ? match.profileA : match.profileB;
    const candidate = input.recipient === "A" ? match.profileB : match.profileA;
    const phone = recipient.candidatePhone ?? recipient.guardianPhone;
    const message = await buildPreviewMessage({ candidate, score: match.score });
    const delivery = await sendApprovedOutbound({
      profileId: recipient.id,
      matchId,
      phone,
      messageType: "PROFILE_PREVIEW",
      message,
      payload: {
        recipient: input.recipient,
        candidatePreview: toAnonymousProfilePreview(candidate),
        approvedByAdmin: true
      }
    });

    const shouldUpdateStatus =
      input.recipient === "A"
        ? match.profileAResponse === null
        : match.profileBResponse === null;

    if (shouldUpdateStatus) {
      await prisma.match.update({
        where: { id: matchId },
        data: {
          status:
            input.recipient === "A"
              ? MatchStatus.PREVIEW_SENT_TO_A
              : MatchStatus.PREVIEW_SENT_TO_B
        }
      });
    }

    await createAuditLog({
      actorType: "admin",
      action: "PROFILE_PREVIEW_SENT",
      entityType: "Match",
      entityId: matchId,
      metadata: {
        recipient: input.recipient,
        phone,
        deliveryMode: delivery.mode,
        deliveryStatus: delivery.deliveryStatus,
        whatsappMessageId: delivery.whatsappMessageId
      }
    });

    return {
      sent: true,
      mock: delivery.mode === "mock",
      deliveryMode: delivery.mode,
      deliveryStatus: delivery.deliveryStatus,
      whatsappMessageId: delivery.whatsappMessageId,
      phone,
      message
    };
  },

  async respond(matchId: string, input: RespondInput, rawPhone?: string, rawMessage?: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });
    if (!match) {
      return { ok: false as const, status: 404, message: "Match not found" };
    }
    const side =
      input.profileId === match.profileAId
        ? "A"
        : input.profileId === match.profileBId
          ? "B"
          : null;
    if (!side) {
      return { ok: false as const, status: 400, message: "profileId does not belong to match" };
    }

    const nextA = side === "A" ? input.response : match.profileAResponse;
    const nextB = side === "B" ? input.response : match.profileBResponse;
    const status = responseStatus(side, input.response, nextA, nextB);
    const updated = await prisma.match.update({
      where: { id: matchId },
      data: {
        profileAResponse: side === "A" ? input.response : undefined,
        profileBResponse: side === "B" ? input.response : undefined,
        status,
        adminStatus:
          status === MatchStatus.MUTUAL_INTEREST ? AdminStatus.PENDING : undefined
      },
      include: matchInclude
    });

    const profile = side === "A" ? match.profileA : match.profileB;
    await createInboundMessage({
      profileId: input.profileId,
      matchId,
      phone: rawPhone ?? profile.candidatePhone ?? profile.guardianPhone,
      response: input.response,
      rawMessage
    });

    await createAuditLog({
      actorType: "user",
      actorId: input.profileId,
      action: "MATCH_RESPONSE_RECORDED",
      entityType: "Match",
      entityId: matchId,
      metadata: { response: input.response, side }
    });

    if (status === MatchStatus.MUTUAL_INTEREST) {
      await createAuditLog({
        actorType: "system",
        action: "MUTUAL_INTEREST_CREATED",
        entityType: "Match",
        entityId: matchId,
        metadata: {}
      });
    }

    return { ok: true as const, match: toMatchSummary(updated) };
  },

  async mockReply(input: MockReplyInput) {
    const response = mapReply(input.message);
    if (!response) {
      return { ok: false as const, status: 400, message: "Unsupported mock reply message" };
    }

    const phoneTail = normalizePhone(input.phone);
    const profile = await prisma.profile.findFirst({
      where: {
        OR: [
          { guardianPhone: { contains: phoneTail } },
          { candidatePhone: { contains: phoneTail } }
        ]
      },
      select: { id: true }
    });
    if (!profile) {
      return { ok: false as const, status: 404, message: "Profile not found for phone" };
    }

    return this.respond(
      input.matchId,
      { profileId: profile.id, response },
      input.phone,
      input.message
    );
  },

  async markMutualInterest(matchId: string) {
    const match = await prisma.match.update({
      where: { id: matchId },
      data: {
        profileAResponse: ResponseType.INTERESTED,
        profileBResponse: ResponseType.INTERESTED,
        status: MatchStatus.MUTUAL_INTEREST,
        adminStatus: AdminStatus.PENDING
      }
    });
    await createAuditLog({
      actorType: "admin",
      action: "MUTUAL_INTEREST_MARKED_MANUALLY",
      entityType: "Match",
      entityId: matchId,
      metadata: {}
    });
    return toMatchSummary(match);
  },

  async adminApprove(matchId: string, input: AdminNotesInput) {
    const existing = await prisma.match.findUnique({ where: { id: matchId } });
    if (!existing) {
      return { ok: false as const, status: 404, message: "Match not found" };
    }
    if (
      existing.status !== MatchStatus.MUTUAL_INTEREST &&
      existing.status !== MatchStatus.ADMIN_REVIEW
    ) {
      return {
        ok: false as const,
        status: 400,
        message: "Match must be MUTUAL_INTEREST or ADMIN_REVIEW"
      };
    }

    const match = await prisma.match.update({
      where: { id: matchId },
      data: {
        adminStatus: AdminStatus.APPROVED,
        status: MatchStatus.ADMIN_APPROVED,
        adminNotes: input.adminNotes
      }
    });
    await createAuditLog({
      actorType: "admin",
      action: "MATCH_ADMIN_APPROVED",
      entityType: "Match",
      entityId: matchId,
      metadata: { adminNotes: input.adminNotes }
    });
    return { ok: true as const, match: toMatchSummary(match) };
  },

  async adminReject(matchId: string, input: AdminNotesInput) {
    const match = await prisma.match.update({
      where: { id: matchId },
      data: {
        adminStatus: AdminStatus.REJECTED,
        status: MatchStatus.CLOSED,
        adminNotes: input.adminNotes
      }
    });
    await createAuditLog({
      actorType: "admin",
      action: "MATCH_ADMIN_REJECTED",
      entityType: "Match",
      entityId: matchId,
      metadata: { adminNotes: input.adminNotes }
    });
    return toMatchSummary(match);
  },

  async shareContact(matchId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: matchInclude
    });
    if (!match) {
      return { ok: false as const, status: 404, message: "Match not found" };
    }
    if (
      match.adminStatus !== AdminStatus.APPROVED ||
      match.status !== MatchStatus.ADMIN_APPROVED
    ) {
      return {
        ok: false as const,
        status: 400,
        message: "Contact can be shared only after admin approval"
      };
    }

    const textForA = (
      await messageTemplateService.getRenderedTemplate("CONTACT_SHARED", {
        candidateFullName: match.profileB.fullName,
        guardianPhone: match.profileB.guardianPhone,
        candidatePhoneLine: match.profileB.candidatePhone
          ? `, candidate ${match.profileB.candidatePhone}`
          : ""
      })
    ).body;
    const textForB = (
      await messageTemplateService.getRenderedTemplate("CONTACT_SHARED", {
        candidateFullName: match.profileA.fullName,
        guardianPhone: match.profileA.guardianPhone,
        candidatePhoneLine: match.profileA.candidatePhone
          ? `, candidate ${match.profileA.candidatePhone}`
          : ""
      })
    ).body;

    const deliveryA = await sendApprovedOutbound({
      profileId: match.profileAId,
      matchId,
      phone: match.profileA.candidatePhone ?? match.profileA.guardianPhone,
      messageType: "CONTACT_SHARED",
      message: textForA,
      payload: { recipient: "A" }
    });
    const deliveryB = await sendApprovedOutbound({
      profileId: match.profileBId,
      matchId,
      phone: match.profileB.candidatePhone ?? match.profileB.guardianPhone,
      messageType: "CONTACT_SHARED",
      message: textForB,
      payload: { recipient: "B" }
    });

    await prisma.match.update({
      where: { id: matchId },
      data: { status: MatchStatus.CONTACT_SHARED, contactSharedAt: new Date() }
    });

    await createAuditLog({
      actorType: "admin",
      action: "CONTACT_SHARED",
      entityType: "Match",
      entityId: matchId,
      metadata: {
        deliveryMode: deliveryA.mode,
        deliveryA: {
          deliveryStatus: deliveryA.deliveryStatus,
          whatsappMessageId: deliveryA.whatsappMessageId
        },
        deliveryB: {
          deliveryStatus: deliveryB.deliveryStatus,
          whatsappMessageId: deliveryB.whatsappMessageId
        }
      }
    });

    return {
      ok: true as const,
      result: {
        contactShared: true,
        matchId,
        deliveryMode: deliveryA.mode,
        deliveryStatus: [deliveryA.deliveryStatus, deliveryB.deliveryStatus]
      }
    };
  }
};
