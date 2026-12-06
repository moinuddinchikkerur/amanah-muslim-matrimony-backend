import { MatchStatus } from "@prisma/client";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { prisma } from "../../db/prisma.js";
import { requireAdminApiKey } from "../../utils/admin-auth.js";
import { fail, ok } from "../../utils/response.js";
import {
  MessageTemplateParamsSchema,
  UpdateMessageTemplateSchema
} from "../messages/message-template.schema.js";
import { messageTemplateService } from "../messages/message-template.service.js";
import {
  AdminNotesSchema,
  MatchParamsSchema,
  SendPreviewSchema
} from "../matches/match.schema.js";
import { matchService } from "../matches/match.service.js";

const AuditLogQuerySchema = z.object({
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  action: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50)
});

const AdminMatchQuerySchema = z.object({
  status: z.nativeEnum(MatchStatus).optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});

export const adminRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/admin/")) {
      await requireAdminApiKey(request, reply);
    }
  });

  app.get("/admin/mutual-interests", async () =>
    ok(
      await prisma.match.findMany({
        where: {
          status: { in: [MatchStatus.MUTUAL_INTEREST, MatchStatus.ADMIN_REVIEW] }
        },
        orderBy: { updatedAt: "desc" },
        include: { profileA: true, profileB: true }
      })
    )
  );

  app.get(
    "/admin/matches",
    { schema: { querystring: AdminMatchQuerySchema } },
    async (request) =>
      ok(
        (
          await prisma.match.findMany({
            where: {
              status: request.query.status,
              score: request.query.minScore ? { gte: request.query.minScore } : undefined
            },
            take: request.query.limit,
            orderBy: { createdAt: "desc" },
            include: { profileA: true, profileB: true }
          })
        ).map((match) => ({
          matchId: match.id,
          profileAId: match.profileAId,
          profileBId: match.profileBId,
          score: match.score,
          scoreBreakdown: match.scoreBreakdown,
          hardRejectReasons: match.hardRejectReasons,
          level:
            match.score >= 80
              ? "Strong"
              : match.score >= 70
                ? "Good"
                : match.score >= 60
                  ? "Possible"
                  : "Weak",
          status: match.status,
          profileAResponse: match.profileAResponse,
          profileBResponse: match.profileBResponse,
          adminStatus: match.adminStatus,
          adminNotes: match.adminNotes,
          contactSharedAt: match.contactSharedAt,
          createdAt: match.createdAt,
          updatedAt: match.updatedAt,
          profileA: match.profileA,
          profileB: match.profileB
        }))
      )
  );

  app.post(
    "/admin/matches/:matchId/approve-send-preview",
    { schema: { params: MatchParamsSchema, body: SendPreviewSchema } },
    async (request, reply) => {
      const result = await matchService.approveAndSendPreview(
        request.params.matchId,
        request.body
      );
      if (!result) {
        return reply.status(404).send(fail("Match not found", "NOT_FOUND"));
      }
      return ok(result);
    }
  );

  app.post(
    "/admin/matches/:matchId/approve",
    { schema: { params: MatchParamsSchema, body: AdminNotesSchema } },
    async (request, reply) => {
      const result = await matchService.adminApprove(request.params.matchId, request.body);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.match);
    }
  );

  app.post(
    "/admin/matches/:matchId/reject",
    { schema: { params: MatchParamsSchema, body: AdminNotesSchema } },
    async (request) =>
      ok(await matchService.adminReject(request.params.matchId, request.body))
  );

  app.post(
    "/admin/matches/:matchId/share-contact",
    { schema: { params: MatchParamsSchema } },
    async (request, reply) => {
      const result = await matchService.shareContact(request.params.matchId);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.result);
    }
  );

  app.get(
    "/admin/message-templates",
    async () => ok(await messageTemplateService.listTemplates())
  );

  app.put(
    "/admin/message-templates/:key",
    { schema: { params: MessageTemplateParamsSchema, body: UpdateMessageTemplateSchema } },
    async (request) =>
      ok(await messageTemplateService.updateTemplate(request.params.key, request.body))
  );

  app.get(
    "/admin/audit-logs",
    { schema: { querystring: AuditLogQuerySchema } },
    async (request) =>
      ok(
        await prisma.auditLog.findMany({
          where: {
            entityType: request.query.entityType,
            entityId: request.query.entityId,
            action: request.query.action
          },
          take: request.query.limit,
          orderBy: { createdAt: "desc" }
        })
      )
  );
};
