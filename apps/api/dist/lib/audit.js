import { prisma } from "./prisma.js";
/** Record a moderation/administration action (never throws). */
export async function audit(actorId, action, targetType, targetId, details) {
    await prisma.auditLog.create({ data: { actorId, action, targetType, targetId, details: details ?? null } }).catch(() => { });
}
//# sourceMappingURL=audit.js.map