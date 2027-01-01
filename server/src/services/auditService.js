import { AuditLog } from "../models/AuditLog.js";
import { logger } from "../utils/logger.js";

export async function recordAudit({
  actor = null,
  action,
  entityType,
  entityId = "",
  summary,
  metadata = {},
  session = null,
}) {
  try {
    const doc = {
      actorId: actor?._id ?? actor?.id ?? null,
      actorName: actor?.name ?? "system",
      actorRoles: Array.isArray(actor?.roles) ? actor.roles : [],
      action,
      entityType,
      entityId: String(entityId ?? ""),
      summary: String(summary).slice(0, 500),
      metadata,
    };
    if (session) {
      await AuditLog.create([doc], { session });
    } else {
      await AuditLog.create(doc);
    }
  } catch (err) {
    logger.warn("Audit log write failed", { action, error: err?.message });
  }
}
