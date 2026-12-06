import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { fail, ok } from "../../utils/response.js";
import {
  PreferenceParamsSchema,
  UpdatePreferenceSchema
} from "./preference.schema.js";
import { preferenceService } from "./preference.service.js";

export const preferenceRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/preferences/:profileId",
    { schema: { params: PreferenceParamsSchema } },
    async (request, reply) => {
      const preference = await preferenceService.getPreference(
        request.params.profileId
      );
      if (!preference) {
        return reply.status(404).send(fail("Preference not found"));
      }
      return ok(preference);
    }
  );

  app.patch(
    "/preferences/:profileId",
    { schema: { params: PreferenceParamsSchema, body: UpdatePreferenceSchema } },
    async (request) =>
      ok(
        await preferenceService.updatePreference(
          request.params.profileId,
          request.body
        )
      )
  );
};
