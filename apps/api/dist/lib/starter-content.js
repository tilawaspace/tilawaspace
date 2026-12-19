/**
 * One-time start-up setup for the live site (runs from server.ts, safe to run on every start):
 *  1. The admin account gets a strong password (only the bcrypt hash is stored here) and ADMIN role.
 *  2. A few content accounts post reminder images: salawat on the Prophet ﷺ, authentic hadiths
 *     with their references, Quran verses and short wisdom sayings.
 * Each step runs once, tracked in SiteSetting, so later password changes and deletions stick.
 * The images ship in apps/api/starter and are copied into the uploads folder when missing.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "./prisma.js";
import { config } from "../config.js";
import { canonicalEmail } from "./email-guard.js";
const ADMIN_HASH = "$2b$12$2mdHfw271e39CTVUrflR9OiNcHWR.a.2Tqp0Fs/G.2QWOYG0QFa3e";
// Google Play reviewers' test account (playreview@tilawaspace.com): a normal member, email already verified.
const PLAY_REVIEW_HASH = "$2b$12$MGxyFFqf99rF47Pb1opWwOXjQU4lfomDLvrAI8qk9pmfRLX.iRbua";
// Huawei AppGallery reviewers' test account (huaweireview@tilawaspace.com): a normal member, email already verified.
// TV store reviewers' test account (lgreview@tilawaspace.com, LG and Samsung): a parent with two children and a
// kids-mode PIN, so "Who's using?" and kids mode can be reviewed on the TV.
const LG_REVIEW_HASH = "$2b$12$7AY7OFcsVa9leN1cGOWyauCDiWwavmPk9ogCmoCjxDQ4/jiQDPI.K";
const LG_REVIEW_PIN_HASH = "$2b$10$afLbcxRZ7ZIUmkXxwacQI.5zIt9hyj/ZGUkR4exNL0Yy6vgXtAPoC";
const HUAWEI_REVIEW_HASH = "$2b$12$fDmFJIA9dgjqk2Lsr/zQH.KdU6ydbbQofFbceUEJJGLrOAemeEZse";
const CONTENT_HASH = "$2b$12$PdTy2QbpKpBtR1H8VQueyehJ9DaGGKfPYuwM.lhuThgMxlyDpRKfu";
const ASSETS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../starter");
const MEDIA_DIR = "starter";
const ACCOUNTS = [
    { username: "salawat", email: "salawat@tilawaspace.com", displayName: "صلّوا على الحبيب ﷺ", bio: "تذكير يومي بالصلاة على النبي ﷺ." },
    { username: "hadith_today", email: "hadith@tilawaspace.com", displayName: "حديث اليوم", bio: "أحاديث نبوية صحيحة مع ذكر مصدرها." },
    { username: "tadabbur", email: "tadabbur@tilawaspace.com", displayName: "تدبّر آية", bio: "آية كل يوم للتأمل والتدبر." },
    { username: "hikam", email: "hikam@tilawaspace.com", displayName: "حِكَم ومواعظ", bio: "كلمات قصيرة تعين على طلب العلم والثبات على القرآن." },
];
// Oldest first; each post is spaced a few hours apart so the feed looks natural.
const POSTS = [
    { by: "hadith_today", img: "hadith-1", text: "أصلحوا نيّاتكم، فبها تُقبل الأعمال 🤍" },
    { by: "tadabbur", img: "ayah-2", text: "القرآن ميسَّر لمن أقبل عليه، فهل من مدَّكر؟", surah: 54, from: 17, to: 17 },
    { by: "salawat", img: "salawat-3", text: "صلاة واحدة بعشر من الله ﷻ، فلا تبخل على نفسك." },
    { by: "hikam", img: "hikma-1", text: "علّموا أبناءكم القرآن صغارًا 🌱" },
    { by: "hadith_today", img: "hadith-2", text: "شرف تعلّم القرآن وتعليمه — شارك تلاوتك وساعد غيرك." },
    { by: "tadabbur", img: "ayah-3", text: "بعد كل عسر يسران، فلا تيأس.", surah: 94, from: 5, to: 6 },
    { by: "salawat", img: "salawat-2", text: "أمرٌ من الله لعباده المؤمنين: صلّوا عليه وسلّموا تسليمًا.", surah: 33, from: 56, to: 56 },
    { by: "hikam", img: "hikma-2", text: "وِرد ثابت ولو صفحة واحدة كل يوم." },
    { by: "hadith_today", img: "hadith-5", text: "القليل الدائم خير من الكثير المنقطع." },
    { by: "hadith_today", img: "hadith-3", text: "اجعل لك وِردًا يوميًا ليكون لك شفيعًا يوم القيامة." },
    { by: "hikam", img: "hikma-3", text: "الاجتهاد طريق الحفظ والإتقان 💪" },
    { by: "tadabbur", img: "ayah-1", text: "طمأنينة القلب في ذكر الله.", surah: 13, from: 28, to: 28 },
    { by: "hadith_today", img: "hadith-4", text: "كلمة طيبة لأخيك في التعليقات صدقة." },
    { by: "salawat", img: "salawat-1", text: "اللهم صلِّ وسلّم وبارك على نبينا محمد ﷺ — أكثروا من الصلاة عليه في يوم الجمعة وليلتها." },
];
const mediaUrl = (name) => `/uploads/${MEDIA_DIR}/${name}.jpg`;
function copyAssets() {
    if (!fs.existsSync(ASSETS))
        return;
    const dir = path.join(config.uploadDir, MEDIA_DIR);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of fs.readdirSync(ASSETS)) {
        const to = path.join(dir, f);
        if (!fs.existsSync(to))
            fs.copyFileSync(path.join(ASSETS, f), to);
    }
}
async function once(key, run) {
    if (await prisma.siteSetting.findUnique({ where: { key } }))
        return;
    await run();
    await prisma.siteSetting.create({ data: { key, value: { doneAt: new Date().toISOString() } } });
}
async function ensureAdmin() {
    const email = "admin@tilawaspace.com";
    const existing = await prisma.user.findFirst({ where: { OR: [{ username: "admin" }, { email }] } });
    const data = { passwordHash: ADMIN_HASH, passwordSet: true, role: "ADMIN", isBanned: false, bannedAt: null, emailVerifiedAt: new Date(), tokenVersion: { increment: 1 } };
    if (existing) {
        await prisma.user.update({ where: { id: existing.id }, data });
    }
    else {
        await prisma.user.create({ data: {
                ...data, tokenVersion: 0, email, emailCanonical: canonicalEmail(email), username: "admin", displayName: "TilawaSpace Admin",
                notificationPrefs: { create: {} },
            } });
    }
    console.log("[starter] admin account ready");
}
async function seedContent() {
    const ids = {};
    for (const a of ACCOUNTS) {
        const found = await prisma.user.findFirst({ where: { OR: [{ username: a.username }, { email: a.email }] } });
        const u = found ?? await prisma.user.create({ data: {
                username: a.username, email: a.email, emailCanonical: canonicalEmail(a.email), displayName: a.displayName, bio: a.bio,
                passwordHash: CONTENT_HASH, emailVerifiedAt: new Date(), isVerified: true, locale: "ar",
                notificationPrefs: { create: {} },
            } });
        ids[a.username] = u.id;
    }
    const hour = 3600_000;
    const start = Date.now() - POSTS.length * 5 * hour;
    for (const [i, p] of POSTS.entries()) {
        const url = mediaUrl(p.img);
        if (await prisma.post.findFirst({ where: { authorId: ids[p.by], mediaUrl: url } }))
            continue;
        await prisma.post.create({ data: {
                authorId: ids[p.by], type: "IMAGE", content: p.text, mediaUrl: url, mediaKind: "IMAGE", language: "ar",
                surahNumber: p.surah ?? null, ayahFrom: p.from ?? null, ayahTo: p.to ?? null, createdAt: new Date(start + i * 5 * hour),
            } });
    }
    console.log(`[starter] ${ACCOUNTS.length} content accounts and ${POSTS.length} posts ready`);
}
/** The content accounts use the plain letter avatar, not one of the post images. */
async function clearContentAvatars() {
    await prisma.user.updateMany({
        where: { username: { in: ACCOUNTS.map((a) => a.username) }, avatarUrl: { startsWith: `/uploads/${MEDIA_DIR}/` } },
        data: { avatarUrl: null },
    });
}
/**
 * The admin account is also the site's official public account: what the admin publishes
 * appears as the verified «مجتمع تلاوة» (@tilawaspace), with the site logo as its picture.
 * Signing in still works with admin@tilawaspace.com (or the new username).
 */
async function makeAdminOfficial() {
    const admin = await prisma.user.findFirst({ where: { OR: [{ email: "admin@tilawaspace.com" }, { username: "admin" }] } });
    if (!admin)
        return;
    const taken = await prisma.user.findFirst({ where: { username: "tilawaspace", NOT: { id: admin.id } } });
    await prisma.user.update({
        where: { id: admin.id },
        data: {
            ...(taken ? {} : { username: "tilawaspace" }),
            displayName: "مجتمع تلاوة",
            bio: "الحساب الرسمي لمجتمع تلاوة — منصة تجمع أهل القرآن: تلاوة وتعلّم وتواصل.",
            avatarUrl: "/brand/tilawaspace-mark-512.png",
            isVerified: true,
        },
    });
    if (taken)
        console.warn("[starter] username @tilawaspace is taken by another member; the official account keeps its username");
    console.log("[starter] official account ready");
}
/** New logo (2026-12): the official account moves to the new mark — only if it still has the old one. */
async function officialNewMark() {
    await prisma.user.updateMany({ where: { avatarUrl: "/brand/tilawaspace-icon-512.png" }, data: { avatarUrl: "/brand/tilawaspace-mark-512.png" } });
}
async function ensurePlayReviewer() {
    await ensureReviewer("playreview", "playreview@tilawaspace.com", "Play Review", PLAY_REVIEW_HASH);
}
async function ensureHuaweiReviewer() {
    await ensureReviewer("huaweireview", "huaweireview@tilawaspace.com", "Huawei Review", HUAWEI_REVIEW_HASH);
}
async function ensureTvReviewer() {
    await ensureReviewer("lgreview", "lgreview@tilawaspace.com", "TV Review", LG_REVIEW_HASH);
    const u = await prisma.user.findUniqueOrThrow({ where: { username: "lgreview" } });
    await prisma.user.update({ where: { id: u.id }, data: { kidsPinHash: LG_REVIEW_PIN_HASH } });
    if ((await prisma.childProfile.count({ where: { parentId: u.id } })) === 0) {
        await prisma.childProfile.createMany({ data: [
                { parentId: u.id, name: "Adam", avatar: "rocket", gender: "MALE", birthYear: new Date().getFullYear() - 8 },
                { parentId: u.id, name: "Nour", avatar: "flower", gender: "FEMALE", birthYear: new Date().getFullYear() - 6 },
            ] });
    }
}
async function ensureReviewer(username, email, displayName, hash) {
    const existing = await prisma.user.findFirst({ where: { OR: [{ username }, { email }] } });
    const data = { passwordHash: hash, passwordSet: true, isBanned: false, bannedAt: null, emailVerifiedAt: new Date() };
    if (existing) {
        await prisma.user.update({ where: { id: existing.id }, data: { ...data, tokenVersion: { increment: 1 } } });
    }
    else {
        await prisma.user.create({ data: {
                ...data, email, emailCanonical: canonicalEmail(email), username, displayName,
                notificationPrefs: { create: {} },
            } });
    }
    console.log(`[starter] ${username} account ready`);
}
export async function runStarterSetup() {
    copyAssets();
    await once("starter.admin.v1", ensureAdmin);
    await once("starter.content.v1", seedContent);
    await once("starter.avatars.v1", clearContentAvatars);
    await once("starter.official.v1", makeAdminOfficial);
    await once("starter.playreview.v1", ensurePlayReviewer);
    await once("starter.huaweireview.v1", ensureHuaweiReviewer);
    await once("starter.tvreview.v1", ensureTvReviewer);
    await once("starter.official-mark.v2", officialNewMark);
}
//# sourceMappingURL=starter-content.js.map