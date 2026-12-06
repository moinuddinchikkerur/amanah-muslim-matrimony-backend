import { z } from "zod";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import QRCode from "qrcode";
import { env } from "../../config/env.js";
import { requireAdminApiKey } from "../../utils/admin-auth.js";
import { fail, ok } from "../../utils/response.js";
import { MockReplySchema } from "../matches/match.schema.js";
import { matchService } from "../matches/match.service.js";
import { whatsappService } from "./whatsapp.service.js";
import {
  extractIncomingMessages,
  parseWhatsAppWebhook
} from "./whatsapp.webhook.js";

const WebhookQuerySchema = z.object({
  "hub.mode": z.string().optional(),
  "hub.challenge": z.string().optional(),
  "hub.verify_token": z.string().optional()
});

const SendPreviewBodySchema = z.object({
  matchId: z.string().uuid(),
  recipient: z.enum(["A", "B"])
});

const TestMessageBodySchema = z.object({
  to: z.string().min(1)
});

export const whatsappRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/whatsapp/status", { preHandler: requireAdminApiKey }, async () => {
    return ok({
      ...whatsappService.getStatus(),
      deliveryMode: env.WHATSAPP_DELIVERY_MODE
    });
  });

  app.post("/whatsapp/connect", { preHandler: requireAdminApiKey }, async () => {
    const status = await whatsappService.connect();
    return ok({
      ...status,
      deliveryMode: env.WHATSAPP_DELIVERY_MODE
    });
  });

  app.post("/whatsapp/pause", { preHandler: requireAdminApiKey }, async () => {
    return ok({
      ...whatsappService.pauseResponder(),
      deliveryMode: env.WHATSAPP_DELIVERY_MODE
    });
  });

  app.post("/whatsapp/resume", { preHandler: requireAdminApiKey }, async () => {
    return ok({
      ...whatsappService.resumeResponder(),
      deliveryMode: env.WHATSAPP_DELIVERY_MODE
    });
  });

  app.get("/whatsapp/qr-data", { preHandler: requireAdminApiKey }, async () => {
    const status = whatsappService.getStatus();
    const currentStatus = status.connected || status.qr ? status : await whatsappService.connect();
    const qrDataUrl = currentStatus.qr
      ? await QRCode.toDataURL(currentStatus.qr, { margin: 2, scale: 8 })
      : undefined;

    return ok({
      ...currentStatus,
      deliveryMode: env.WHATSAPP_DELIVERY_MODE,
      qrDataUrl
    });
  });

  app.get("/whatsapp/qr", { preHandler: requireAdminApiKey }, async (_request, reply) => {
    const status = whatsappService.getStatus();
    const currentStatus = status.qr ? status : await whatsappService.connect();

    if (currentStatus.connected) {
      return reply.type("text/html").send(`
        <!doctype html>
        <html>
          <head><title>WhatsApp Connected</title></head>
          <body style="font-family: system-ui; padding: 32px;">
            <h1>WhatsApp is connected</h1>
            <p>User: ${currentStatus.userJid ?? "linked"}</p>
          </body>
        </html>
      `);
    }

    if (!currentStatus.qr) {
      return reply.type("text/html").send(`
        <!doctype html>
        <html>
          <head><meta http-equiv="refresh" content="3"><title>WhatsApp Pairing</title></head>
          <body style="font-family: system-ui; padding: 32px;">
            <h1>Waiting for pairing QR...</h1>
            <p>This page refreshes automatically.</p>
          </body>
        </html>
      `);
    }

    const qrDataUrl = await QRCode.toDataURL(currentStatus.qr, {
      margin: 2,
      scale: 8
    });

    return reply.type("text/html").send(`
      <!doctype html>
      <html>
        <head><meta http-equiv="refresh" content="20"><title>WhatsApp Pairing QR</title></head>
        <body style="font-family: system-ui; padding: 32px; max-width: 560px;">
          <h1>Scan WhatsApp QR</h1>
          <p>Open WhatsApp on your phone, go to Linked devices, and scan this QR.</p>
          <img src="${qrDataUrl}" alt="WhatsApp pairing QR" style="width: 320px; height: 320px;" />
          <p>This page refreshes automatically.</p>
        </body>
      </html>
    `);
  });

  app.get(
    "/webhooks/whatsapp",
    { schema: { querystring: WebhookQuerySchema } },
    async (request, reply) => {
      const mode = request.query["hub.mode"];
      const challenge = request.query["hub.challenge"];
      const token = request.query["hub.verify_token"];

      if (
        mode === "subscribe" &&
        challenge &&
        env.WHATSAPP_VERIFY_TOKEN &&
        token === env.WHATSAPP_VERIFY_TOKEN
      ) {
        return reply.type("text/plain").send(challenge);
      }

      return reply.status(403).send(fail("Webhook verification failed", "UNAUTHORIZED"));
    }
  );

  app.post("/webhooks/whatsapp", async (request) => {
    const payload = parseWhatsAppWebhook(request.body);
    const messages = extractIncomingMessages(payload);
    const results = await Promise.all(
      messages.map((entry) => whatsappService.handleIncomingMessage(entry))
    );

    return ok({
      received: messages.length,
      handled: results.filter((result) => result.handled).length
    });
  });

  app.post(
    "/whatsapp/test",
    { preHandler: requireAdminApiKey, schema: { body: TestMessageBodySchema } },
    async (request) => {
      const result = await whatsappService.sendTestMessage(request.body.to);

      return ok(result);
    }
  );

  app.post(
    "/whatsapp/send-preview",
    { preHandler: requireAdminApiKey, schema: { body: SendPreviewBodySchema } },
    async (request, reply) => {
      const result = await matchService.approveAndSendPreview(request.body.matchId, {
        recipient: request.body.recipient
      });
      if (!result) {
        return reply.status(404).send(fail("Match not found", "NOT_FOUND"));
      }
      return ok(result);
    }
  );

  app.post(
    "/webhooks/whatsapp/mock-reply",
    { schema: { body: MockReplySchema } },
    async (request, reply) => {
      const result = await matchService.mockReply(request.body);
      if (!result.ok) {
        return reply
          .status(result.status)
          .send(fail(result.message, result.status === 404 ? "NOT_FOUND" : "BAD_REQUEST"));
      }
      return ok(result.match);
    }
  );
};
