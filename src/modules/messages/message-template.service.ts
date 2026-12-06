import { prisma } from "../../db/prisma.js";

export const DEFAULT_MESSAGE_TEMPLATES = {
  WHATSAPP_TEST_MESSAGE: {
    title: "WhatsApp Test Message",
    description: "Sent from the admin WhatsApp tab to verify delivery.",
    body: "Assalamu alaikum. This is a test message from Aamanah. Your WhatsApp connection is working."
  },
  WHATSAPP_GREETING: {
    title: "WhatsApp Greeting Auto Reply",
    description:
      "Auto-reply sent when someone messages a greeting like hi or hello.",
    body: [
      "Assalamu alaikum.",
      "",
      "Welcome to Aamanah Matrimonial Services.",
      "",
      "We currently help with:",
      "1 - New profile onboarding",
      "2 - Biodata creation",
      "3 - Match introductions",
      "4 - Support from our team",
      "",
      "Reply with:",
      "1 - Create profile",
      "2 - Know our process",
      "3 - Speak to our team"
    ].join("\n")
  },
  PROFILE_PREVIEW: {
    title: "Profile Preview",
    description:
      "Preview message shared with candidates/families before they respond. Available placeholders: {candidateProfileCode}, {candidateAge}, {candidateCity}, {candidateEducation}, {candidateProfession}, {candidateFamilySummary}, {matchLevel}",
    body: [
      "Assalamu alaikum,",
      "",
      "We would like to share a profile for your consideration.",
      "",
      "Profile ID: {candidateProfileCode}",
      "Age: {candidateAge}",
      "City: {candidateCity}",
      "Education: {candidateEducation}",
      "Profession: {candidateProfession}",
      "Family: {candidateFamilySummary}",
      "Match level: {matchLevel}",
      "",
      "Would you like to continue with this profile?",
      "",
      "Reply with:",
      "1 - Interested",
      "2 - Not interested",
      "3 - Need more details"
    ].join("\n")
  },
  BIODATA_SHARE_CAPTION: {
    title: "Biodata Share Caption",
    description:
      "Caption sent with the generated biodata image. Available placeholders: {fullName}",
    body: "Assalamu alaikum. Please find the biodata prepared for {fullName}."
  },
  CONTACT_SHARED: {
    title: "Contact Share Message",
    description:
      "Sent once both sides are approved. Available placeholders: {candidateFullName}, {guardianPhone}, {candidatePhoneLine}",
    body: "Contact approved for {candidateFullName}: guardian {guardianPhone}{candidatePhoneLine}"
  }
} as const;

export type MessageTemplateKey = keyof typeof DEFAULT_MESSAGE_TEMPLATES;

export async function ensureDefaultMessageTemplates() {
  await Promise.all(
    Object.entries(DEFAULT_MESSAGE_TEMPLATES).map(([key, template]) =>
      prisma.messageTemplate.upsert({
        where: { key },
        update: {},
        create: {
          key,
          title: template.title,
          description: template.description,
          body: template.body
        }
      })
    )
  );
}

export function renderTemplate(
  body: string,
  values: Record<string, string | number | null | undefined>
): string {
  return body.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, token: string) => {
    const value = values[token];
    return value === null || value === undefined ? "" : String(value);
  });
}

export const messageTemplateService = {
  async listTemplates() {
    await ensureDefaultMessageTemplates();
    return prisma.messageTemplate.findMany({ orderBy: { key: "asc" } });
  },

  async updateTemplate(key: MessageTemplateKey, input: { body: string; title?: string; description?: string }) {
    await ensureDefaultMessageTemplates();
    return prisma.messageTemplate.update({
      where: { key },
      data: {
        body: input.body,
        title: input.title,
        description: input.description
      }
    });
  },

  async getRenderedTemplate(
    key: MessageTemplateKey,
    values: Record<string, string | number | null | undefined>
  ) {
    await ensureDefaultMessageTemplates();
    const template = await prisma.messageTemplate.findUnique({ where: { key } });
    const fallback = DEFAULT_MESSAGE_TEMPLATES[key];
    const body = template?.body ?? fallback.body;
    return {
      key,
      body: renderTemplate(body, values)
    };
  }
};
