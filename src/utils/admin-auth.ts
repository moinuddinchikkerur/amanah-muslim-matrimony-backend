import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "../config/env.js";
import { fail } from "./response.js";

export async function requireAdminApiKey(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const key = request.headers["x-admin-api-key"];
  if (typeof key !== "string" || key !== env.ADMIN_API_KEY) {
    await reply.status(401).send(fail("Missing or invalid admin API key", "UNAUTHORIZED"));
  }
}
