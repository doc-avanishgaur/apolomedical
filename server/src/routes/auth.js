import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { User, VALID_ROLES } from "../models/User.js";
import { Session } from "../models/Session.js";
import { env } from "../config/env.js";
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../utils/password.js";
import {
  requireAuth,
  requireRole,
  SESSION_COOKIE_NAME,
} from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import {
  badRequest,
  conflict,
  notFound,
  tooManyRequests,
  unauthorized,
} from "../utils/errors.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 200 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(tooManyRequests("Too many login attempts. Please wait 15 minutes.")),
});

const loginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(1).max(200),
});

const createUserSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  password: z.string().min(8).max(200),
  roles: z.array(z.enum(VALID_ROLES)).min(1),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  roles: z.array(z.enum(VALID_ROLES)).min(1).optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).max(200).optional(),
});

function setSessionCookie(res, rawToken) {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
    maxAge: env.sessionTtlMs,
  });
}

router.post("/login", loginLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const email = req.validatedBody.email.toLowerCase().trim();
    const { password } = req.validatedBody;

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !user.active) {
      return next(unauthorized("Invalid email or password."));
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      return next(
        tooManyRequests("Account temporarily locked after failed attempts. Try again shortly."),
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLoginAttempts = 0;
      }
      await user.save();
      await recordAudit({
        actor: user,
        action: "auth.login_failed",
        entityType: "user",
        entityId: user._id,
        summary: `Failed login attempt for ${user.email}`,
      });
      return next(unauthorized("Invalid email or password."));
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    const rawToken = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + env.sessionTtlMs);

    await Session.create({
      tokenHash: sha256Hex(rawToken),
      csrfToken,
      userId: user._id,
      ip: req.ip || "",
      userAgent: String(req.get("user-agent") || "").slice(0, 400),
      expiresAt,
    });

    setSessionCookie(res, rawToken);
    await recordAudit({
      actor: user,
      action: "auth.login",
      entityType: "user",
      entityId: user._id,
      summary: `User signed in: ${user.email}`,
    });

    return res.json({
      user: user.toSafeJSON(),
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", requireAuth, requireCsrf, async (req, res, next) => {
  try {
    await Session.deleteOne({ _id: req.session._id });
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: env.cookieSameSite,
      path: "/",
    });
    await recordAudit({
      actor: req.user,
      action: "auth.logout",
      entityType: "user",
      entityId: req.user._id,
      summary: `User signed out: ${req.user.email}`,
    });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({
    user: req.user.toSafeJSON(),
    csrfToken: req.session.csrfToken,
  });
});

// Owner-only user management
router.get("/users", requireAuth, requireRole("owner"), async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: 1 });
    return res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/users",
  requireAuth,
  requireCsrf,
  requireRole("owner"),
  validate({ body: createUserSchema }),
  async (req, res, next) => {
    try {
      const { name, email, password, roles } = req.validatedBody;
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return next(conflict("A user with this email already exists."));
      }
      const passwordHash = await hashPassword(password);
      const user = await User.create({
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        roles: [...new Set(roles)],
        active: true,
      });
      await recordAudit({
        actor: req.user,
        action: "user.created",
        entityType: "user",
        entityId: user._id,
        summary: `Created user ${user.email} with roles [${user.roles.join(", ")}]`,
      });
      return res.status(201).json({ user: user.toSafeJSON() });
    } catch (err) {
      return next(err);
    }
  },
);

router.patch(
  "/users/:id",
  requireAuth,
  requireCsrf,
  requireRole("owner"),
  validate({ body: updateUserSchema }),
  async (req, res, next) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return next(notFound("User not found."));

      const { name, roles, active, password } = req.validatedBody;
      if (String(user._id) === String(req.user._id) && active === false) {
        return next(badRequest("You cannot deactivate your own account."));
      }
      if (name !== undefined) user.name = name.trim();
      if (roles !== undefined) user.roles = [...new Set(roles)];
      if (active !== undefined) user.active = active;
      if (password !== undefined) user.passwordHash = await hashPassword(password);
      await user.save();

      if (active === false) {
        await Session.deleteMany({ userId: user._id });
      }

      await recordAudit({
        actor: req.user,
        action: "user.updated",
        entityType: "user",
        entityId: user._id,
        summary: `Updated user ${user.email} (active=${user.active}, roles=[${user.roles.join(", ")}])`,
      });

      return res.json({ user: user.toSafeJSON() });
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
