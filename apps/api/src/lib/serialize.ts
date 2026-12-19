import type { Prisma, User } from "@prisma/client";

/** Fields safe to show anywhere a user is referenced. */
export const userSummarySelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  accountType: true,
  isTeacher: true,
  isVerified: true,
  country: true,
} satisfies Prisma.UserSelect;

/** Public profile — strips secrets and privacy-controlled contact details. */
export function publicUser(u: User, viewerId?: string) {
  const {
    passwordHash: _ph, contactEmail, contactPhone, email, isBanned: _b, emailVerifiedAt,
    tokenVersion: _tv, bannedAt: _ba, banReason: _br, lastSeenAt: _ls, messagePrivacy, kidsPinHash: _kp,
    passwordSet, googleUid, appleSub, appleRefreshToken: _art, ...rest
  } = u;
  const isSelf = viewerId === u.id;
  return {
    ...rest,
    email: isSelf ? email : undefined,
    emailVerified: isSelf ? !!emailVerifiedAt : undefined,
    messagePrivacy: isSelf ? messagePrivacy : undefined,
    hasPassword: isSelf ? passwordSet : undefined,
    googleLinked: isSelf ? !!googleUid : undefined,
    appleLinked: isSelf ? !!appleSub : undefined,
    contactEmail: isSelf || u.showContact ? contactEmail : null,
    contactPhone: isSelf || u.showContact ? contactPhone : null,
  };
}
