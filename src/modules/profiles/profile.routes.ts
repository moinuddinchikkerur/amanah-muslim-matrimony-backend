import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { fail, ok } from "../../utils/response.js";
import { MatchForProfileQuerySchema } from "../matches/match.schema.js";
import { matchService } from "../matches/match.service.js";
import { UpdatePreferenceSchema } from "../preferences/preference.schema.js";
import {
  CreateProfileSchema,
  ProfileListQuerySchema,
  ProfileParamsSchema,
  UpdateBiodataSchema,
  UpdatePaymentSchema,
  UpdateProfileSchema,
  UpdateProfileStatusSchema
} from "./profile.schema.js";
import { profileService } from "./profile.service.js";

export const profileRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    "/profiles",
    { schema: { body: CreateProfileSchema } },
    async (request) => ok(await profileService.createProfile(request.body))
  );

  app.get(
    "/profiles",
    { schema: { querystring: ProfileListQuerySchema } },
    async (request) => ok(await profileService.listProfiles(request.query))
  );

  app.get(
    "/profiles/:profileId",
    { schema: { params: ProfileParamsSchema } },
    async (request, reply) => {
      const profile = await profileService.getProfile(request.params.profileId);
      if (!profile) {
        return reply.status(404).send(fail("Profile not found", "NOT_FOUND"));
      }
      return ok(profile);
    }
  );

  app.patch(
    "/profiles/:profileId",
    { schema: { params: ProfileParamsSchema, body: UpdateProfileSchema } },
    async (request) =>
      ok(await profileService.updateProfile(request.params.profileId, request.body))
  );

  app.put(
    "/profiles/:profileId/preferences",
    { schema: { params: ProfileParamsSchema, body: UpdatePreferenceSchema } },
    async (request, reply) => {
      const result = await profileService.upsertPreferences(
        request.params.profileId,
        request.body
      );
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.preference);
    }
  );

  app.patch(
    "/profiles/:profileId/payment",
    { schema: { params: ProfileParamsSchema, body: UpdatePaymentSchema } },
    async (request, reply) => {
      const profile = await profileService.updatePayment(
        request.params.profileId,
        request.body
      );
      if (!profile) {
        return reply.status(404).send(fail("Profile not found", "NOT_FOUND"));
      }
      return ok(profile);
    }
  );

  app.patch(
    "/profiles/:profileId/biodata",
    { schema: { params: ProfileParamsSchema, body: UpdateBiodataSchema } },
    async (request, reply) => {
      const profile = await profileService.updateBiodata(
        request.params.profileId,
        request.body
      );
      if (!profile) {
        return reply.status(404).send(fail("Profile not found", "NOT_FOUND"));
      }
      return ok(profile);
    }
  );

  app.get(
    "/profiles/:profileId/biodata/image",
    { schema: { params: ProfileParamsSchema } },
    async (request, reply) => {
      const image = await profileService.getBiodataImage(request.params.profileId);
      if (!image) {
        return reply.status(404).send(fail("Biodata image not found", "NOT_FOUND"));
      }
      return reply.type(image.contentType).send(image.content);
    }
  );

  app.patch(
    "/profiles/:profileId/activate",
    { schema: { params: ProfileParamsSchema } },
    async (request, reply) => {
      const result = await profileService.activateProfile(request.params.profileId);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail("Profile cannot be activated", "BUSINESS_RULE_FAILED", result.reasons));
      }
      return ok(result.profile);
    }
  );

  app.patch(
    "/profiles/:profileId/status",
    { schema: { params: ProfileParamsSchema, body: UpdateProfileStatusSchema } },
    async (request) =>
      ok(await profileService.updateProfileStatus(request.params.profileId, request.body))
  );

  app.get(
    "/profiles/:profileId/matches",
    { schema: { params: ProfileParamsSchema, querystring: MatchForProfileQuerySchema } },
    async (request) =>
      ok(
        await matchService.listMatchesForProfile(
          request.params.profileId,
          request.query
        )
      )
  );
};
