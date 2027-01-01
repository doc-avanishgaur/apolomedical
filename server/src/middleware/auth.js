import { Session } from "../models/Session.js";
import { User } from "../models/User.js";
import { sha256Hex } from "../utils/password.js";
import { forbidden, unauthorized } from "../utils/errors.js";

export const SESSION_COOKIE_NAME = "bloom_session";

export async function attachSession(req) {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken || typeof rawToken !== "string") return null;

  const tokenHash = sha256Hex(rawToken);
  const session = await Session.findOne({
    tokenHash,
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!session) return null;

  const user = await User.findById(session.userId);
  if (!user || !user.active) {
    await Session.deleteOne({ _id: session._id });
    return null;
  }

  req.session = session;
  req.user = user;
  return { session, user };
}

export async function requireAuth(req, _res, next) {
  try {
    const result = await attachSession(req);
    if (!result) {
      return next(unauthorized("Please sign in to continue."));
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized("Please sign in to continue."));
    }
    const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      return next(
        forbidden(`Required role: ${allowedRoles.join(" or ")}.`),
      );
    }
    return next();
  };
}
