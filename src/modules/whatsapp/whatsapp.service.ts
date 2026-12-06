import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  type AnyMessageContent,
  type WASocket,
  type WAMessage,
  type proto
} from "@whiskeysockets/baileys";
import {
  Direction,
  MatchStatus,
  ResponseType,
  type Prisma
} from "@prisma/client";
import path from "node:path";
import pino from "pino";
import { env } from "../../config/env.js";
import { prisma } from "../../db/prisma.js";
import { messageTemplateService } from "../messages/message-template.service.js";
import { logger } from "../../utils/logger.js";

type WhatsAppTextRequest = {
  to: string;
  body: string;
  profileId: string;
  matchId?: string;
  messageType?: string;
};

type WhatsAppDocumentRequest = {
  to: string;
  profileId: string;
  body?: string;
  fileName: string;
  mimeType: string;
  document: Buffer;
  messageType?: string;
};

type WhatsAppImageRequest = {
  to: string;
  profileId: string;
  body?: string;
  fileName?: string;
  mimeType: string;
  image: Buffer;
  messageType?: string;
};

type WhatsAppInteractiveButton = {
  id: "1" | "2" | "3";
  title: string;
};

type SendResult = {
  messageId: string;
  whatsappMessageId?: string;
  deliveryStatus: string;
};

type IncomingMessage = {
  from: string;
  selectedOptionId: string;
  whatsappMessageId?: string;
};

type WhatsAppConnectionStatus = {
  connected: boolean;
  connecting: boolean;
  responderEnabled: boolean;
  qr?: string;
  userJid?: string;
};

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

function toJid(phone: string): string {
  return `${normalizePhone(phone)}@s.whatsapp.net`;
}

function extractResponseType(text: string): ResponseType | null {
  const normalized = text.trim();
  if (normalized === "1") {
    return ResponseType.INTERESTED;
  }
  if (normalized === "2") {
    return ResponseType.REJECTED;
  }
  if (normalized === "3") {
    return ResponseType.MORE_DETAILS;
  }
  return null;
}

function isGreetingMessage(text: string): boolean {
  const normalized = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "");
  return [
    "hi",
    "hello",
    "hey",
    "salam",
    "assalamualaikum",
    "assalamu alaikum",
    "asalamualaikum",
    "aoa"
  ].includes(normalized);
}

function getDisconnectStatusCode(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "output" in error &&
    typeof error.output === "object" &&
    error.output !== null &&
    "statusCode" in error.output &&
    typeof error.output.statusCode === "number"
  ) {
    return error.output.statusCode;
  }
  return undefined;
}

function selectedOptionFromMessage(message: proto.IMessage | null | undefined): string | null {
  return (
    message?.buttonsResponseMessage?.selectedButtonId ??
    message?.templateButtonReplyMessage?.selectedId ??
    message?.listResponseMessage?.singleSelectReply?.selectedRowId ??
    message?.conversation ??
    message?.extendedTextMessage?.text ??
    null
  );
}

function textMessage(text: string): AnyMessageContent {
  return { text };
}

export class WhatsAppService {
  private socket: WASocket | null = null;
  private connectPromise: Promise<void> | null = null;
  private qr: string | undefined;
  private connected = false;
  private userJid: string | undefined;
  private responderEnabled = true;

  isConfigured(): boolean {
    return this.connected;
  }

  getStatus(): WhatsAppConnectionStatus {
    return {
      connected: this.connected,
      connecting: this.connectPromise !== null,
      responderEnabled: this.responderEnabled,
      qr: this.qr,
      userJid: this.userJid
    };
  }

  pauseResponder(): WhatsAppConnectionStatus {
    this.responderEnabled = false;
    return this.getStatus();
  }

  resumeResponder(): WhatsAppConnectionStatus {
    this.responderEnabled = true;
    return this.getStatus();
  }

  async connect(): Promise<WhatsAppConnectionStatus> {
    if (this.socket && this.connected) {
      return this.getStatus();
    }

    if (this.connectPromise) {
      await this.connectPromise;
      return this.getStatus();
    }

    this.connectPromise = this.openSocket();
    await this.connectPromise;
    return this.getStatus();
  }

  async sendTestMessage(to: string): Promise<{
    configured: boolean;
    whatsappMessageId?: string;
    status?: string;
  }> {
    const socket = await this.getSocket();
    const template = await messageTemplateService.getRenderedTemplate(
      "WHATSAPP_TEST_MESSAGE",
      {}
    );
    const sent = await socket.sendMessage(
      toJid(to),
      textMessage(template.body)
    );

    logger.info({ to, whatsappMessageId: sent?.key.id }, "whatsapp test message sent");

    return {
      configured: true,
      whatsappMessageId: sent?.key.id ?? undefined,
      status: "sent"
    };
  }

  async sendDirectTextMessage(to: string, body: string): Promise<void> {
    await this.sendBaileysMessage(to, textMessage(body));
  }

  async sendTextMessage(input: WhatsAppTextRequest): Promise<SendResult> {
    const content = textMessage(input.body);
    const sent = await this.sendBaileysMessage(input.to, content);
    const payload: Prisma.InputJsonObject = {
      type: "text",
      text: input.body
    };

    const record = await prisma.whatsAppMessage.create({
      data: {
        profileId: input.profileId,
        matchId: input.matchId,
        phone: input.to,
        direction: Direction.OUTBOUND,
        messageType: input.messageType ?? "GENERIC",
        payload,
        whatsappMessageId: sent?.key.id ?? undefined,
        deliveryStatus: "sent"
      },
      select: { id: true }
    });

    return {
      messageId: record.id,
      whatsappMessageId: sent?.key.id ?? undefined,
      deliveryStatus: "sent"
    };
  }

  async sendDocumentMessage(input: WhatsAppDocumentRequest): Promise<SendResult> {
    const sent = await this.sendBaileysMessage(input.to, {
      document: input.document,
      mimetype: input.mimeType,
      fileName: input.fileName,
      caption: input.body
    });
    const payload: Prisma.InputJsonObject = {
      type: "document",
      fileName: input.fileName,
      mimeType: input.mimeType,
      caption: input.body ?? null
    };

    const record = await prisma.whatsAppMessage.create({
      data: {
        profileId: input.profileId,
        phone: input.to,
        direction: Direction.OUTBOUND,
        messageType: input.messageType ?? "GENERIC_DOCUMENT",
        payload,
        whatsappMessageId: sent?.key.id ?? undefined,
        deliveryStatus: "sent"
      },
      select: { id: true }
    });

    return {
      messageId: record.id,
      whatsappMessageId: sent?.key.id ?? undefined,
      deliveryStatus: "sent"
    };
  }

  async sendImageMessage(input: WhatsAppImageRequest): Promise<SendResult> {
    const sent = await this.sendBaileysMessage(input.to, {
      image: input.image,
      mimetype: input.mimeType,
      fileName: input.fileName,
      caption: input.body
    });
    const payload: Prisma.InputJsonObject = {
      type: "image",
      fileName: input.fileName ?? null,
      mimeType: input.mimeType,
      caption: input.body ?? null
    };

    const record = await prisma.whatsAppMessage.create({
      data: {
        profileId: input.profileId,
        phone: input.to,
        direction: Direction.OUTBOUND,
        messageType: input.messageType ?? "GENERIC_IMAGE",
        payload,
        whatsappMessageId: sent?.key.id ?? undefined,
        deliveryStatus: "sent"
      },
      select: { id: true }
    });

    return {
      messageId: record.id,
      whatsappMessageId: sent?.key.id ?? undefined,
      deliveryStatus: "sent"
    };
  }

  async sendInteractiveMessage(input: {
    to: string;
    body: string;
    profileId: string;
    matchId?: string;
    messageType?: string;
    buttons: WhatsAppInteractiveButton[];
  }): Promise<SendResult> {
    const body = [
      input.body,
      "",
      ...input.buttons.map((button) => `${button.id}. ${button.title}`)
    ].join("\n");
    const content = textMessage(body);
    const sent = await this.sendBaileysMessage(input.to, content);
    const payload: Prisma.InputJsonObject = {
      type: "numbered_options",
      text: body,
      options: input.buttons
    };

    const record = await prisma.whatsAppMessage.create({
      data: {
        profileId: input.profileId,
        matchId: input.matchId,
        phone: input.to,
        direction: Direction.OUTBOUND,
        messageType: input.messageType ?? "GENERIC",
        payload,
        whatsappMessageId: sent?.key.id ?? undefined,
        deliveryStatus: "sent"
      },
      select: { id: true }
    });

    return {
      messageId: record.id,
      whatsappMessageId: sent?.key.id ?? undefined,
      deliveryStatus: "sent"
    };
  }

  async sendProfilePreview(input: {
    to: string;
    profileId: string;
    matchId: string;
    candidateCode: string;
    summary: string;
  }): Promise<SendResult> {
    return this.sendInteractiveMessage({
      to: input.to,
      profileId: input.profileId,
      matchId: input.matchId,
      messageType: "PROFILE_PREVIEW",
      body: `Profile ${input.candidateCode}: ${input.summary}\n\nPlease select one option by replying with the number only.`,
      buttons: [
        { id: "1", title: "Interested" },
        { id: "2", title: "Reject" },
        { id: "3", title: "More Details" }
      ]
    });
  }

  async handleIncomingMessage(input: IncomingMessage): Promise<{ handled: boolean }> {
    const isGreeting = isGreetingMessage(input.selectedOptionId);
    const phone = normalizePhone(input.from);
    const profile = await prisma.profile.findFirst({
      where: {
        OR: [
          { guardianPhone: { contains: phone.slice(-10) } },
          { candidatePhone: { contains: phone.slice(-10) } }
        ]
      },
      select: { id: true }
    });

    if (!profile) {
      if (isGreeting) {
        const template = await messageTemplateService.getRenderedTemplate(
          "WHATSAPP_GREETING",
          {}
        );
        await this.sendDirectTextMessage(input.from, template.body);
        logger.info({ from: input.from }, "whatsapp greeting auto reply sent to unknown sender");
        return { handled: true };
      }
      logger.info({ from: input.from }, "whatsapp inbound sender not matched");
      return { handled: false };
    }

    const latestMessage = await prisma.whatsAppMessage.findFirst({
      where: {
        profileId: profile.id,
        matchId: { not: null },
        direction: Direction.OUTBOUND,
        messageType: "PROFILE_PREVIEW"
      },
      orderBy: { createdAt: "desc" },
      select: { matchId: true }
    });

    await prisma.whatsAppMessage.create({
      data: {
        profileId: profile.id,
        matchId: latestMessage?.matchId,
        phone: input.from,
        direction: Direction.INBOUND,
        messageType: isGreeting ? "GREETING" : "MATCH_RESPONSE",
        payload: {
          selectedOptionId: input.selectedOptionId,
          from: input.from
        },
        whatsappMessageId: input.whatsappMessageId
      }
    });

    if (isGreeting) {
      const template = await messageTemplateService.getRenderedTemplate(
        "WHATSAPP_GREETING",
        {}
      );
      await this.sendTextMessage({
        to: input.from,
        profileId: profile.id,
        body: template.body,
        messageType: "GREETING_AUTO_REPLY"
      });
      return { handled: true };
    }

    const responseType = extractResponseType(input.selectedOptionId);
    if (!latestMessage?.matchId || !responseType) {
      return { handled: true };
    }

    const match = await prisma.match.findUnique({
      where: { id: latestMessage.matchId },
      select: {
        id: true,
        profileAId: true,
        profileBId: true,
        profileAResponse: true,
        profileBResponse: true
      }
    });

    if (!match) {
      return { handled: true };
    }

    const data =
      match.profileAId === profile.id
        ? { profileAResponse: responseType }
        : { profileBResponse: responseType };

    const nextAResponse =
      match.profileAId === profile.id ? responseType : match.profileAResponse;
    const nextBResponse =
      match.profileBId === profile.id ? responseType : match.profileBResponse;
    const status =
      nextAResponse === ResponseType.INTERESTED &&
        nextBResponse === ResponseType.INTERESTED
        ? MatchStatus.MUTUAL_INTEREST
        : responseType === ResponseType.REJECTED
          ? MatchStatus.CLOSED
          : undefined;

    await prisma.match.update({
      where: { id: match.id },
      data: { ...data, status }
    });

    return { handled: true };
  }

  private async getSocket(): Promise<WASocket> {
    await this.connect();

    if (!this.socket || !this.connected) {
      throw new Error("WhatsApp Baileys socket is not connected. Scan the QR code first.");
    }

    return this.socket;
  }

  private async sendBaileysMessage(
    to: string,
    content: AnyMessageContent
  ): Promise<WAMessage | undefined> {
    const socket = await this.getSocket();
    return socket.sendMessage(toJid(to), content);
  }

  private async openSocket(): Promise<void> {
    try {
      const authDir = path.resolve(process.cwd(), env.WHATSAPP_AUTH_DIR);
      const { state, saveCreds } = await useMultiFileAuthState(authDir);

      const socket = makeWASocket({
        auth: state,
        logger: pino({ level: "silent" }),
        printQRInTerminal: false,
        markOnlineOnConnect: false,
        syncFullHistory: false
      });

      this.socket = socket;

      socket.ev.on("creds.update", saveCreds);
      socket.ev.on("connection.update", (update) => {
        if (update.qr) {
          this.qr = update.qr;
          logger.info("whatsapp baileys qr received");
        }

        if (update.connection === "open") {
          this.connected = true;
          this.qr = undefined;
          this.userJid = socket.user?.id;
          logger.info({ userJid: this.userJid }, "whatsapp baileys connected");
        }

        if (update.connection === "close") {
          this.connected = false;
          const statusCode = getDisconnectStatusCode(update.lastDisconnect?.error);
          logger.warn({ statusCode }, "whatsapp baileys disconnected");

          if (statusCode !== DisconnectReason.loggedOut) {
            this.connectPromise = null;
            void this.connect();
          }
        }
      });

      socket.ev.on("messages.upsert", (event) => {
        for (const message of event.messages) {
          console.log({ message }, "whatsapp baileys message received");
          void this.handleBaileysMessage(message);
        }
      });
    } finally {
      this.connectPromise = null;
    }
  }

  private async handleBaileysMessage(message: WAMessage): Promise<void> {
    if (message.key.fromMe || (!message.key.remoteJid && !message.key.remoteJidAlt) || !message.message) {
      return;
    }

    if (!this.responderEnabled) {
      logger.info(
        { from: message.key.remoteJidAlt ?? message.key.remoteJid },
        "whatsapp responder paused, inbound ignored"
      );
      return;
    }

    const selectedOptionId = selectedOptionFromMessage(message.message);
    if (!selectedOptionId) {
      return;
    }
    await this.handleIncomingMessage({
      from: message.key.remoteJidAlt ?? message.key.remoteJid!,
      selectedOptionId,
      whatsappMessageId: message.key.id ?? undefined
    });
  }
}

export const whatsappService = new WhatsAppService();
