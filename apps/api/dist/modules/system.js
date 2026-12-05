import { Router } from "express";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { config } from "../config.js";
import { mailProviders } from "../lib/mailer.js";
import { fcmConfigured, hmsConfigured } from "../lib/push.js";
/** Server & storage health for the admin dashboard (admins only). */
export const systemRouter = Router();
/** Size and file count of a folder (walks at most 100k files). */
async function folderUsage(dir) {
    let bytes = 0, files = 0;
    const stack = [dir];
    while (stack.length && files < 100_000) {
        const d = stack.pop();
        let entries;
        try {
            entries = await fs.readdir(d, { withFileTypes: true });
        }
        catch {
            continue;
        }
        for (const e of entries) {
            const p = path.join(d, e.name);
            if (e.isDirectory())
                stack.push(p);
            else if (e.isFile()) {
                try {
                    bytes += (await fs.stat(p)).size;
                    files++;
                }
                catch { /* removed meanwhile */ }
            }
        }
    }
    return { bytes, files };
}
systemRouter.get("/admin/system", requireAuth, requireRole("ADMIN"), async (_req, res) => {
    await fs.mkdir(config.uploadDir, { recursive: true }).catch(() => { });
    const [disk, uploadsOnDisk, byKind, dbSize, tables] = await Promise.all([
        fs.statfs(config.uploadDir).then((s) => ({ total: s.blocks * s.bsize, free: s.bavail * s.bsize })).catch(() => null),
        folderUsage(config.uploadDir),
        prisma.upload.groupBy({ by: ["kind"], _count: { _all: true }, _sum: { size: true } }),
        prisma.$queryRaw `SELECT pg_database_size(current_database()) AS size`,
        prisma.$queryRaw `
      SELECT c.relname AS name, pg_total_relation_size(c.oid) AS size, c.reltuples::bigint AS rows
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY pg_total_relation_size(c.oid) DESC LIMIT 8`,
    ]);
    const mem = process.memoryUsage();
    res.json({
        disk: disk && { totalBytes: disk.total, freeBytes: disk.free, usedBytes: disk.total - disk.free },
        uploads: {
            folderBytes: uploadsOnDisk.bytes,
            files: uploadsOnDisk.files,
            byKind: Object.fromEntries(byKind.map((k) => [k.kind, { count: k._count._all, bytes: k._sum.size ?? 0 }])),
            maxUploadMb: config.maxUploadMb,
        },
        database: {
            bytes: Number(dbSize[0]?.size ?? 0),
            tables: tables.map((t) => ({ name: t.name, bytes: Number(t.size), rows: Math.max(0, Number(t.rows)) })),
        },
        server: {
            node: process.version,
            platform: `${os.type()} ${os.release()}`,
            cpus: os.cpus().length,
            loadAvg: os.loadavg().map((n) => Math.round(n * 100) / 100),
            memory: { processRss: mem.rss, heapUsed: mem.heapUsed, systemTotal: os.totalmem(), systemFree: os.freemem() },
            uptimeSec: Math.round(process.uptime()),
            systemUptimeSec: Math.round(os.uptime()),
            environment: config.isProd ? "production" : "development",
        },
        services: { mail: mailProviders(), push: { fcm: fcmConfigured(), hms: hmsConfigured() } },
    });
});
//# sourceMappingURL=system.js.map