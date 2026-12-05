import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { config } from "../config.js";
export const hashPassword = (pw) => bcrypt.hash(pw, config.isTest ? 4 : 11);
export const verifyPassword = (pw, hash) => bcrypt.compare(pw, hash);
export function signToken(user) {
    return jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion ?? 0 }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn,
    });
}
export function verifyToken(token) {
    return jwt.verify(token, config.jwtSecret);
}
//# sourceMappingURL=auth.js.map