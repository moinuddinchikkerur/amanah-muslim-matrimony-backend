import { type Prisma } from "@prisma/client";
import { prisma } from "../db/prisma.js";

export async function createAuditLog(entry: {
  actorType: "system" | "admin" | "user";
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorType: entry.actorType,
      actorId: entry.actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      metadata: (entry.metadata ?? {}) as Prisma.InputJsonObject
    }
  });
}
