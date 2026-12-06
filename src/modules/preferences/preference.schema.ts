import { z } from "zod";
import { PreferenceInputSchema } from "../profiles/profile.schema.js";

export const PreferenceParamsSchema = z.object({
  profileId: z.string().uuid()
});

export const UpdatePreferenceSchema = PreferenceInputSchema;

export type UpdatePreferenceInput = z.infer<typeof UpdatePreferenceSchema>;
