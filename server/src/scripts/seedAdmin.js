/**
 * Idempotent admin/owner seed script reading credentials strictly from environment variables
 * (server/.env): OWNER_NAME, OWNER_EMAIL, OWNER_PASS (or OWNER_PASSWORD),
 * and optional OWNER_IS_PHARMACIST (defaults to "true").
 *
 * Usage:
 *   npm run seed:admin
 *
 * Safe to re-run whenever OWNER_NAME, OWNER_EMAIL, or OWNER_PASS changes in server/.env.
 */
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import { User } from "../models/User.js";
import { Session } from "../models/Session.js";
import { hashPassword } from "../utils/password.js";
import { getOrCreateSettings } from "../services/settingsService.js";
import { recordAudit } from "../services/auditService.js";

async function main() {
  const name = (process.env.OWNER_NAME || "").trim();
  const email = (process.env.OWNER_EMAIL || "").toLowerCase().trim();
  const password = process.env.OWNER_PASS || process.env.OWNER_PASSWORD || "";
  const isPharmacistRaw = process.env.OWNER_IS_PHARMACIST ?? "true";

  if (!name || name.length < 2) {
    throw new Error("OWNER_NAME must be set (min 2 chars) in server/.env.");
  }
  if (!email || !email.includes("@")) {
    throw new Error("A valid OWNER_EMAIL must be set in server/.env.");
  }
  if (!password || password.length < 8) {
    throw new Error("OWNER_PASS (or OWNER_PASSWORD) must be set (min 8 chars) in server/.env.");
  }

  const roles = ["owner"];
  if (/^(y|yes|true|1)$/i.test(String(isPharmacistRaw))) {
    roles.push("pharmacist");
  }

  await connectDB(env.mongoUri);
  await getOrCreateSettings();

  const passwordHash = await hashPassword(password);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.roles = [...new Set([...existing.roles.filter((r) => r === "staff"), ...roles])];
    existing.active = true;
    existing.failedLoginAttempts = 0;
    existing.lockedUntil = null;
    await existing.save();
    await Session.deleteMany({ userId: existing._id });

    await recordAudit({
      actor: existing,
      action: "user.admin_seeded_update",
      entityType: "user",
      entityId: existing._id,
      summary: `Synced admin/owner account details via seed:admin for ${existing.email} (roles: [${existing.roles.join(", ")}])`,
    });

    console.log(
      `Updated existing admin account: ${existing.email} | Name: ${existing.name} | Roles: [${existing.roles.join(", ")}]`,
    );
  } else {
    const user = await User.create({
      name,
      email,
      passwordHash,
      roles,
      active: true,
    });

    await recordAudit({
      actor: user,
      action: "user.admin_seeded_create",
      entityType: "user",
      entityId: user._id,
      summary: `Created admin/owner account via seed:admin for ${user.email} (roles: [${user.roles.join(", ")}])`,
    });

    console.log(
      `Created admin account: ${user.email} | Name: ${user.name} | Roles: [${user.roles.join(", ")}]`,
    );
  }

  await disconnectDB();
}

main().catch((err) => {
  console.error("seed:admin failed:", err.message);
  process.exit(1);
});
