import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
export class HttpError extends Error {
    status;
    code;
    details;
    constructor(status, message, code, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}
export const badRequest = (msg) => new HttpError(400, msg, "BAD_REQUEST");
export const unauthorized = (msg = "Authentication required") => new HttpError(401, msg, "UNAUTHORIZED");
export const forbidden = (msg = "You do not have permission to do this") => new HttpError(403, msg, "FORBIDDEN");
export const notFound = (what = "Resource") => new HttpError(404, `${what} not found`, "NOT_FOUND");
export const conflict = (msg) => new HttpError(409, msg, "CONFLICT");
export const notFoundHandler = (req, _res, next) => {
    next(new HttpError(404, `Route ${req.method} ${req.path} not found`, "NOT_FOUND"));
};
export const errorHandler = (err, _req, res, _next) => {
    if (err instanceof ZodError) {
        res.status(400).json({
            error: { code: "VALIDATION_ERROR", message: "Invalid input", issues: err.issues.map((i) => ({ path: i.path.join("."), code: i.code, ...("format" in i ? { format: String(i.format) } : {}), message: i.message })) },
        });
        return;
    }
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: { code: err.code ?? "ERROR", message: err.message, ...(err.details ? { details: err.details } : {}) } });
        return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2002") {
            res.status(409).json({ error: { code: "CONFLICT", message: "Already exists" } });
            return;
        }
        if (err.code === "P2025") {
            res.status(404).json({ error: { code: "NOT_FOUND", message: "Resource not found" } });
            return;
        }
    }
    if (err?.name === "MulterError") {
        const tooLarge = err.code === "LIMIT_FILE_SIZE";
        res.status(tooLarge ? 413 : 400).json({ error: { code: tooLarge ? "FILE_TOO_LARGE" : "UPLOAD_ERROR", message: err.message } });
        return;
    }
    // Client errors raised by libraries (e.g. static file server, body parser): keep their 4xx status.
    const status = Number(err?.status ?? err?.statusCode);
    if (status >= 400 && status < 500) {
        res.status(status).json({ error: { code: status === 404 ? "NOT_FOUND" : "BAD_REQUEST", message: status === 413 ? "Request too large" : "Bad request" } });
        return;
    }
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error" } });
};
//# sourceMappingURL=errors.js.map