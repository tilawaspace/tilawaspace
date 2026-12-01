import type { Request, RequestHandler } from "express";
import type { User } from "@prisma/client";
import { verifyToken } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { forbidden, HttpError, unauthorized } from "../lib/errors.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

async function loadUser(req: Request): Promise<User | undefined> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return undefined;
  try {
    const payload = verifyToken(header.slice(7));
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.isBanned) return undefined;
    return user;
  } catch {
    return undefined;
  }
}

/** Attaches req.user when a valid token is present; never fails. */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  req.user = await loadUser(req);
  next();
};

export const requireAuth: RequestHandler = async (req, _res, next) => {
  req.user = await loadUser(req);
  if (!req.user) return next(unauthorized());
  next();
};

export const requireRole =
  (...roles: Array<User["role"]>): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };

export const requireTeacher: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!req.user.isTeacher && req.user.accountType !== "INSTITUTION") {
    return next(forbidden("Upgrade to a teacher profile to use the workspace"));
  }
  next();
};

/** Non-null current user (use after requireAuth). */
export const me = (req: Request): User => {
  if (!req.user) throw unauthorized();
  return req.user;
};

/**
 * Unverified accounts may browse, edit their own settings and verify their email,
 * but cannot publish or interact (posts, comments, follows, reviews, workspace…).
 */
const VERIFY_EXEMPT = [/^\/auth\//, /^\/contact$/, /^\/users\/me(\/|$)/];
export const requireVerifiedForWrites: RequestHandler = async (req, _res, next) => {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return next();
  if (VERIFY_EXEMPT.some((r) => r.test(req.path))) return next();
  const user = await loadUser(req);
  if (user && !user.emailVerifiedAt) return next(new HttpError(403, "Please verify your email address first", "EMAIL_NOT_VERIFIED"));
  next();
};
