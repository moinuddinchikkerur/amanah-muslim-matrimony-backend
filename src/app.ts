import sensible from "@fastify/sensible";
import Fastify, { type FastifyInstance } from "fastify";
import {
  serializerCompiler,
  validatorCompiler
} from "fastify-type-provider-zod";
import { adminRoutes } from "./modules/admin/admin.routes.js";
import { matchRoutes } from "./modules/matches/match.routes.js";
import { preferenceRoutes } from "./modules/preferences/preference.routes.js";
import { profileRoutes } from "./modules/profiles/profile.routes.js";
import { whatsappRoutes } from "./modules/whatsapp/whatsapp.routes.js";
import { fail } from "./utils/response.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(sensible);
  await app.register(profileRoutes);
  await app.register(preferenceRoutes);
  await app.register(matchRoutes);
  await app.register(whatsappRoutes);
  await app.register(adminRoutes);

  app.get("/health", async () => ({ success: true, data: { status: "ok" } }));

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "request failed");
    const statusCode = error.statusCode ?? 500;
    const code = statusCode === 400 ? "VALIDATION_ERROR" : "INTERNAL_ERROR";
    void reply
      .status(statusCode)
      .send(fail(statusCode >= 500 ? "Internal server error" : error.message, code));
  });

  return app;
}
