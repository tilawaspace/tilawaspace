import { Router } from "express";
import { z } from "zod";
import path from "node:path";
import fs from "node:fs/promises";
import { prisma } from "../lib/prisma.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { me, requireAuth } from "../middleware/auth.js";
import { config } from "../config.js";
import { assertOwnUpload } from "./uploads.js";

/**
 * "My adhan": the adhan recorded in the user's own voice. Private — only the owner can list or play it here;
 * it becomes public only when the owner shares it as an AUDIO post (a normal post, deletable on its own).
 */
export const adhansRouter = Router();
adhansRouter.use(requireAuth);

const MAX = 20;

const serialize = (a: { id: string; title: string; url: string; durationSec: number; fajr: boolean; postId: string | null; createdAt: Date }) => ({
  id: a.id, title: a.title, url: a.url, durationSec: a.durationSec, fajr: a.fajr, postId: a.postId, createdAt: a.createdAt.toISOString(),
});

adhansRouter.get("/", async (req, res) => {
  const list = await prisma.voiceAdhan.findMany({ where: { userId: me(req).id }, orderBy: { createdAt: "desc" } });
  // A shared post that was deleted since: forget the link.
  const postIds = list.map((a) => a.postId).filter((x): x is string => !!x);
  const alive = new Set((await prisma.post.findMany({ where: { id: { in: postIds } }, select: { id: true } })).map((p) => p.id));
  res.json({ adhans: list.map((a) => serialize({ ...a, postId: a.postId && alive.has(a.postId) ? a.postId : null })) });
});

adhansRouter.post("/", async (req, res) => {
  const input = z
    .object({ url: z.string().min(1).max(300), title: z.string().trim().max(80).default(""), durationSec: z.number().int().min(0).max(3600).default(0), fajr: z.boolean().default(false) })
    .parse(req.body);
  const userId = me(req).id;
  await assertOwnUpload(userId, input.url, ["AUDIO"]);
  if ((await prisma.voiceAdhan.count({ where: { userId } })) >= MAX) throw badRequest(`You can keep up to ${MAX} recordings. Delete one first.`);
  const a = await prisma.voiceAdhan.create({ data: { ...input, userId } });
  res.status(201).json({ adhan: serialize(a) });
});

async function own(req: Parameters<typeof me>[0], id: string) {
  const a = await prisma.voiceAdhan.findUnique({ where: { id } });
  if (!a) throw notFound("Adhan");
  if (a.userId !== me(req).id) throw forbidden();
  return a;
}

adhansRouter.patch("/:id", async (req, res) => {
  const a = await own(req, String(req.params.id));
  const data = z.object({ title: z.string().trim().max(80), fajr: z.boolean(), postId: z.string().max(40).nullable() }).partial().parse(req.body);
  if (data.postId) {
    const p = await prisma.post.findUnique({ where: { id: data.postId }, select: { authorId: true, mediaUrl: true } });
    if (!p || p.authorId !== a.userId || p.mediaUrl !== a.url) throw badRequest("That post is not this recording");
  }
  const updated = await prisma.voiceAdhan.update({ where: { id: a.id }, data });
  res.json({ adhan: serialize(updated) });
});

adhansRouter.delete("/:id", async (req, res) => {
  const a = await own(req, String(req.params.id));
  await prisma.voiceAdhan.delete({ where: { id: a.id } });
  // Remove the file too, unless a post (the shared one) still plays it.
  const used = await prisma.post.count({ where: { mediaUrl: a.url } });
  if (!used) {
    await prisma.upload.deleteMany({ where: { url: a.url, userId: a.userId } });
    if (a.url.startsWith("/uploads/")) await fs.rm(path.join(config.uploadDir, path.basename(a.url)), { force: true }).catch(() => {});
  }
  res.status(204).end();
});
