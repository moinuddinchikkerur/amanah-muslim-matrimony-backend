import { z } from "zod";
import { DEFAULT_MESSAGE_TEMPLATES } from "./message-template.service.js";

export const MessageTemplateParamsSchema = z.object({
  key: z.enum(Object.keys(DEFAULT_MESSAGE_TEMPLATES) as [keyof typeof DEFAULT_MESSAGE_TEMPLATES, ...(keyof typeof DEFAULT_MESSAGE_TEMPLATES)[]])
});

export const UpdateMessageTemplateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  body: z.string().min(1)
});
