import type { Request } from "express";
import { z } from "zod";

/** Parse `?limit=&cursor=` pagination params. Cursor is an ISO date (createdAt) or id. */
export function pageParams(req: Request, max = 50) {
  const q = z
    .object({ limit: z.coerce.number().int().min(1).max(max).default(20), cursor: z.string().optional() })
    .parse(req.query);
  return q;
}

export function page<T extends { id: string }>(items: T[], limit: number) {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;
  return { data, nextCursor: hasMore ? data[data.length - 1].id : null };
}

export const idParam = (req: Request, name = "id") => z.string().min(1).parse(req.params[name]);
