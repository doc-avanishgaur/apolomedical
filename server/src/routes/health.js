import { Router } from "express";
import mongoose from "mongoose";
import { checkReplicaSetStatus } from "../config/db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Minimal public status endpoint — exposes no secrets or internal topology.
router.get("/", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Authenticated readiness check verifying DB connectivity & replica-set transactions.
router.get("/ready", requireAuth, async (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const rs = await checkReplicaSetStatus();
  const ok = readyState === 1 && rs.ok && rs.transactionsSupported;
  res.status(ok ? 200 : 503).json({
    ok,
    dbConnected: readyState === 1,
    transactionsSupported: rs.transactionsSupported,
    time: new Date().toISOString(),
  });
});

export default router;
