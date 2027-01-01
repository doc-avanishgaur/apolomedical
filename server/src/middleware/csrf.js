import crypto from "node:crypto";
import { forbidden } from "../utils/errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function requireCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (!req.session) return next();

  const headerToken = req.get("x-csrf-token");
  if (!headerToken || typeof headerToken !== "string") {
    return next(forbidden("Missing CSRF token.", "CSRF_INVALID"));
  }

  const expected = Buffer.from(req.session.csrfToken, "utf8");
  const actual = Buffer.from(headerToken, "utf8");
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return next(forbidden("Invalid CSRF token.", "CSRF_INVALID"));
  }
  return next();
}
