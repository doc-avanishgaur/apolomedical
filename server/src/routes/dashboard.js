import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { getDashboardMetrics } from "../services/dashboardService.js";
import { StockMovement } from "../models/StockMovement.js";

const router = Router();

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const [metrics, recentMovements] = await Promise.all([
      getDashboardMetrics(),
      StockMovement.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("itemId", "code name baseUnit")
        .populate("batchId", "batchNumber batchKey expiryMonth expiryYear expiryNotApplicable")
        .lean(),
    ]);

    return res.json({
      ...metrics,
      recentMovements: recentMovements.map((m) => ({
        id: String(m._id),
        type: m.type,
        itemCode: m.itemId?.code || "",
        itemName: m.itemId?.name || "",
        baseUnit: m.itemId?.baseUnit || "",
        batchNumber: m.batchId?.batchNumber || m.batchId?.batchKey || "",
        qtyDeltaBase: m.qtyDeltaBase,
        sellingTotalPaise: m.sellingTotalPaise,
        businessDate: m.businessDate,
        actorName: m.actorName,
        reason: m.reason,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
