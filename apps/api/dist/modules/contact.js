import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { notFound } from "../lib/errors.js";
import { page, pageParams } from "../lib/http.js";
import { config } from "../config.js";
import { sendMail } from "../lib/mailer.js";
import { renderEmail } from "../lib/email-templates.js";
export const contactRouter = Router();
const limiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: config.isTest ? 10_000 : 8, standardHeaders: true, legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message: "Too many requests, please try again later." } } });
export const CONTACT_SUBJECTS = ["GENERAL", "SUPPORT", "REPORT", "TEACHERS", "PARTNERSHIP", "SUGGESTION"];
contactRouter.post("/contact", limiter, optionalAuth, async (req, res) => {
    const input = z
        .object({
        name: z.string().trim().min(1).max(120),
        email: z.email().max(200),
        subject: z.enum(CONTACT_SUBJECTS),
        message: z.string().trim().min(10, "Message is too short").max(5000),
    })
        .parse(req.body);
    const msg = await prisma.contactMessage.create({ data: { ...input, userId: req.user?.id } });
    if (process.env.CONTACT_INBOX) {
        const mail = renderEmail({
            lang: "ar",
            subject: `[TilawaSpace] ${input.subject} — ${input.name}`,
            preheader: input.message.slice(0, 90),
            heading: `رسالة جديدة من صفحة «تواصل معنا» (${input.subject})`,
            paragraphs: [`${input.name} <${input.email}>`, input.message],
            button: { label: "فتح لوحة التحكم", url: `${config.appUrl.replace(/\/$/, "")}/admin?tab=messages` },
        });
        sendMail(process.env.CONTACT_INBOX, mail.subject, mail.text, mail.html, ["contact"]).catch(() => { });
    }
    res.status(201).json({ id: msg.id });
});
contactRouter.get("/admin/messages", requireAuth, requireRole("ADMIN", "MODERATOR"), async (req, res) => {
    const { limit, cursor } = pageParams(req);
    const { handled } = z.object({ handled: z.enum(["true", "false"]).default("false") }).parse(req.query);
    const items = await prisma.contactMessage.findMany({
        where: { handled: handled === "true" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    res.json(page(items, limit));
});
contactRouter.patch("/admin/messages/:id", requireAuth, requireRole("ADMIN", "MODERATOR"), async (req, res) => {
    const { handled } = z.object({ handled: z.boolean() }).parse(req.body);
    const msg = await prisma.contactMessage.findUnique({ where: { id: String(req.params.id) } });
    if (!msg)
        throw notFound("Message");
    res.json({ message: await prisma.contactMessage.update({ where: { id: msg.id }, data: { handled } }) });
});
//# sourceMappingURL=contact.js.map