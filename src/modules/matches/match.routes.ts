import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { requireAdminApiKey } from "../../utils/admin-auth.js";
import { fail, ok } from "../../utils/response.js";
import {
  GenerateMatchesSchema,
  MatchListQuerySchema,
  MatchParamsSchema,
  RespondSchema,
  SendPreviewSchema
} from "./match.schema.js";
import { matchService } from "./match.service.js";

export const matchRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/matches/generate",
    { schema: { body: GenerateMatchesSchema } },
    async (request, reply) => {
      const result = await matchService.generateMatches(request.body);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.result);
    }
  );

  app.get(
    "/matches",
    { schema: { querystring: MatchListQuerySchema } },
    async (request) => ok(await matchService.listMatches(request.query))
  );

  app.get(
    "/matches/:matchId",
    { schema: { params: MatchParamsSchema } },
    async (request, reply) => {
      const match = await matchService.getMatch(request.params.matchId);
      if (!match) {
        return reply.status(404).send(fail("Match not found", "NOT_FOUND"));
      }
      return ok(match);
    }
  );

  app.post(
    "/matches/:matchId/send-preview",
    { schema: { params: MatchParamsSchema, body: SendPreviewSchema } },
    async (request, reply) => {
      const result = await matchService.preparePreview(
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
    "/matches/:matchId/respond",
    { schema: { params: MatchParamsSchema, body: RespondSchema } },
    async (request, reply) => {
      const result = await matchService.respond(request.params.matchId, request.body);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.match);
    }
  );

  app.post(
    "/matches/:matchId/mark-mutual-interest",
    {
      preHandler: requireAdminApiKey,
      schema: { params: MatchParamsSchema }
    },
    async (request) => ok(await matchService.markMutualInterest(request.params.matchId))
  );
};
