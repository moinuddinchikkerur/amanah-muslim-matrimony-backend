import { prisma } from "../../db/prisma.js";
import type { UpdatePreferenceInput } from "./preference.schema.js";

export const preferenceService = {
  async getPreference(profileId: string) {
    return prisma.preference.findUnique({ where: { profileId } });
  },

  async updatePreference(profileId: string, input: UpdatePreferenceInput) {
    return prisma.preference.update({
      where: { profileId },
      data: input
    });
  }
};
