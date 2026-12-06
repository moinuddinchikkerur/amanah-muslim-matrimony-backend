import { MatchStatus, ResponseType } from "@prisma/client";
import { z } from "zod";

export const GenerateMatchesSchema = z.object({
  profileId: z.string().uuid()
});

export const MatchListQuerySchema = z.object({
  status: z.nativeEnum(MatchStatus).optional(),
  minScore: z.coerce.number().int().min(0).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const MatchForProfileQuerySchema = MatchListQuerySchema;

export const MatchParamsSchema = z.object({
  matchId: z.string().uuid()
});

export const SendPreviewSchema = z.object({
  recipient: z.enum(["A", "B"])
});

export const RespondSchema = z.object({
  profileId: z.string().uuid(),
  response: z.nativeEnum(ResponseType)
});

export const MockReplySchema = z.object({
  phone: z.string().min(8),
  matchId: z.string().uuid(),
  message: z.string().min(1)
});

export const AdminNotesSchema = z.object({
  adminNotes: z.string().min(1).optional()
});

export type GenerateMatchesInput = z.infer<typeof GenerateMatchesSchema>;
export type MatchListQuery = z.infer<typeof MatchListQuerySchema>;
export type SendPreviewInput = z.infer<typeof SendPreviewSchema>;
export type RespondInput = z.infer<typeof RespondSchema>;
export type MockReplyInput = z.infer<typeof MockReplySchema>;
export type AdminNotesInput = z.infer<typeof AdminNotesSchema>;
