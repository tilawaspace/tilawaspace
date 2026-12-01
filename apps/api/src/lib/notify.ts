import { prisma } from "./prisma.js";

type Category = "social" | "reviews" | "teaching";

const CATEGORY: Record<string, Category> = {
  FOLLOW: "social",
  LIKE: "social",
  COMMENT: "social",
  REPLY: "social",
  EVALUATION: "reviews",
  REVIEW: "reviews",
};

const SYSTEM = new Set(["VERIFICATION_APPROVED", "VERIFICATION_REJECTED"]);

/**
 * Create an in-app notification, honouring the recipient's preferences.
 * Never notifies a user about their own actions.
 */
export async function notify(opts: {
  userId: string;
  actorId?: string | null;
  type: string;
  entityId?: string | null;
  data?: Record<string, unknown>;
}) {
  if (opts.actorId && opts.actorId === opts.userId) return;
  // Account/system notices (e.g. verification decisions) are always delivered.
  if (!SYSTEM.has(opts.type)) {
    const category = CATEGORY[opts.type] ?? "teaching";
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId: opts.userId } });
    if (prefs && prefs[category] === false) return;
  }
  await prisma.notification.create({
    data: {
      userId: opts.userId,
      actorId: opts.actorId ?? null,
      type: opts.type,
      entityId: opts.entityId ?? null,
      data: (opts.data ?? undefined) as object | undefined,
    },
  });
  // Push / email delivery hooks would be dispatched here (FCM, APNs, HMS Push Kit).
}

export async function notifyMany(userIds: string[], opts: Omit<Parameters<typeof notify>[0], "userId">) {
  await Promise.all([...new Set(userIds)].map((userId) => notify({ ...opts, userId })));
}
