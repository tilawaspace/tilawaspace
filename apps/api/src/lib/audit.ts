import { prisma } from "./prisma.js";

/** Record a moderation/administration action (never throws). */
export async function audit(actorId: string | null, action: string, targetType: string, targetId: string, details?: string | null) {
  await prisma.auditLog.create({ data: { actorId, action, targetType, targetId, details: details ?? null } }).catch(() => {});
}
