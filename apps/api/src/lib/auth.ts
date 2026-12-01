import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { config } from "../config.js";

export interface TokenPayload {
  sub: string;
  role: string;
  /** Token version; tokens with an older version are rejected (revocation). */
  v?: number;
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, config.isTest ? 4 : 11);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export function signToken(user: { id: string; role: string; tokenVersion?: number }) {
  return jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion ?? 0 }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, config.jwtSecret) as TokenPayload;
}
