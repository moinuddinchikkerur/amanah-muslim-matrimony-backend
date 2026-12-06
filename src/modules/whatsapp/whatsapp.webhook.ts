export type WhatsAppWebhookPayload = {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          id?: string;
          from?: string;
          text?: {
            body?: string;
          };
          button?: {
            text?: string;
            payload?: string;
          };
          interactive?: {
            button_reply?: {
              title?: string;
              id?: string;
            };
            list_reply?: {
              title?: string;
              id?: string;
            };
          };
        }>;
      };
    }>;
  }>;
};

export type ParsedWhatsAppMessage = {
  from: string;
  selectedOptionId: string;
  whatsappMessageId?: string;
};

export function parseWhatsAppWebhook(payload: unknown): WhatsAppWebhookPayload {
  if (typeof payload === "object" && payload !== null) {
    return payload as WhatsAppWebhookPayload;
  }
  return {};
}

export function extractIncomingMessages(
  payload: WhatsAppWebhookPayload
): ParsedWhatsAppMessage[] {
  const messages: ParsedWhatsAppMessage[] = [];

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) {
        if (!message.from) {
          continue;
        }

        const selectedOptionId =
          message.interactive?.button_reply?.id ??
          message.interactive?.list_reply?.id ??
          message.button?.payload;

        if (!selectedOptionId) {
          continue;
        }

        messages.push({
          from: message.from,
          selectedOptionId,
          whatsappMessageId: message.id
        });
      }
    }
  }

  return messages;
}
