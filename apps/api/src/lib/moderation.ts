import type { User } from "@prisma/client";
import { prisma } from "./prisma.js";
import { badRequest, forbidden, notFound } from "./errors.js";
import { audit } from "./audit.js";

const RANK = { USER: 0, MODERATOR: 1, ADMIN: 2 } as const;

/**
 * Permission rule for acting on another account: you can never act on yourself,
 * and only on accounts with a strictly lower role (admins cannot be banned at all
 * until they are demoted by another admin).
 */
export function assertCanModerate(actor: User, target: User) {
  if (actor.id === target.id) throw badRequest("You cannot perform this action on your own account");
  if (RANK[target.role] >= RANK[actor.role]) throw forbidden("You cannot moderate an account with an equal or higher role");
}

export async function banUser(actor: User, targetId: string, reason: string) {
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw notFound("User");
  assertCanModerate(actor, target);
  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { isBanned: true, bannedAt: new Date(), banReason: reason },
  });
  await audit(actor.id, "USER_BANNED", "USER", target.id, reason);
  return updated;
}

export async function unbanUser(actor: User, targetId: string) {
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw notFound("User");
  assertCanModerate(actor, target);
  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { isBanned: false, bannedAt: null, banReason: null },
  });
  await audit(actor.id, "USER_UNBANNED", "USER", target.id);
  return updated;
}
