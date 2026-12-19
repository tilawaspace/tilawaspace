import { publishUser } from "./realtime.js";
import { prisma } from "./prisma.js";
import { NOTIF_TEXT } from "./notif-text.js";
import { pushInBackground } from "./push.js";
const CATEGORY = {
    FOLLOW: "social",
    LIKE: "social",
    COMMENT: "social",
    REPLY: "social",
    EVALUATION: "reviews",
    REVIEW: "reviews",
};
const SYSTEM = new Set(["VERIFICATION_APPROVED", "VERIFICATION_REJECTED"]);
const APP_NAME = { ar: "مجتمع تلاوة", en: "TilawaSpace" };
/** Where a notification opens (mirrors the web Notifications page). */
export function notificationLink(type, entityId, data, actorUsername) {
    const childId = typeof data?.childId === "string" ? data.childId : null;
    if (childId && type !== "CERTIFICATE")
        return `/kids/${childId}`;
    switch (type) {
        case "GUARDIAN_INVITATION": return "/kids";
        case "GUARDIAN_LINKED":
        case "GUARDIAN_DECLINED":
        case "GUARDIAN_UNLINKED": return `/workspace/students/${entityId}`;
        case "FOLLOW": return actorUsername ? `/u/${actorUsername}` : "/notifications";
        case "LIKE":
        case "COMMENT":
        case "REPLY":
        case "EVALUATION": return `/p/${entityId}`;
        case "COMPETITION_REQUEST":
        case "COMPETITION_JOINED":
        case "COMPETITION_APPROVED":
        case "COMPETITION_DECLINED":
        case "COMPETITION_REMOVED":
        case "COMPETITION_UPDATED":
        case "COMPETITION_REMINDER":
        case "COMPETITION_RESULTS":
        case "COMPETITION_WON":
            return entityId ? `/p/${entityId}` : "/notifications";
        case "COMPETITION_CANCELLED": return entityId ? `/p/${entityId}` : "/notifications";
        case "REVIEW": return "/settings";
        case "INVITATION":
        case "LESSON_SCHEDULED":
        case "LESSON_UPDATED":
        case "LESSON_CANCELLED":
        case "LESSON_REMINDER":
        case "ABSENCE":
        case "STUDENT_OF_MONTH": return "/learning";
        case "ASSESSMENT": return `/learning/${entityId}`;
        case "INVITATION_ACCEPTED":
        case "INVITATION_DECLINED": return `/workspace/students/${entityId}`;
        case "CERTIFICATE": return `/certificates/${entityId}`;
        case "VERIFICATION_APPROVED":
        case "VERIFICATION_REJECTED": return "/settings?tab=verification";
        case "ANNOUNCEMENT": return typeof data?.link === "string" ? data.link : "/notifications";
        default:
            return type.startsWith("REVIEW_") ? `/review/${entityId}` : "/notifications";
    }
}
/**
 * Create an in-app notification, honouring the recipient's preferences, and push it to
 * the recipient's devices when push is enabled. Never notifies a user about their own actions.
 */
export async function notify(opts) {
    if (opts.actorId && opts.actorId === opts.userId)
        return;
    const prefs = await prisma.notificationPreference.findUnique({ where: { userId: opts.userId } });
    // Account/system notices (e.g. verification decisions) are always delivered.
    if (!SYSTEM.has(opts.type)) {
        const category = CATEGORY[opts.type] ?? "teaching";
        if (prefs && prefs[category] === false)
            return;
    }
    const n = await prisma.notification.create({
        data: {
            userId: opts.userId,
            actorId: opts.actorId ?? null,
            type: opts.type,
            entityId: opts.entityId ?? null,
            data: (opts.data ?? undefined),
        },
        include: { actor: { select: { displayName: true, username: true } } },
    });
    publishUser(opts.userId, { type: "notification" });
    if (prefs?.push === false)
        return;
    const text = NOTIF_TEXT[opts.type];
    if (!text)
        return;
    const childName = typeof opts.data?.childName === "string" ? opts.data.childName : null;
    pushInBackground([opts.userId], (lang) => ({
        title: n.actor?.displayName ?? APP_NAME[lang],
        body: childName ? `${text[lang]} — ${childName}` : text[lang],
        link: notificationLink(opts.type, opts.entityId, opts.data, n.actor?.username),
        tag: `n-${n.id}`,
        data: { type: opts.type, notificationId: n.id },
    }));
}
export async function notifyMany(userIds, opts) {
    await Promise.all([...new Set(userIds)].map((userId) => notify({ ...opts, userId })));
}
//# sourceMappingURL=notify.js.map