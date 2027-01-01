import { Router } from "express";
import { z } from "zod";
import { StockMovement } from "../models/StockMovement.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import { getIstDateString } from "../utils/dates.js";
import { postSale } from "../services/stockService.js";

const router = Router();

const saleSchema = z.object({
  itemId: z.string().min(1),
  batchId: z.string().min(1),
  quantity: z.number().int().min(1).max(100000),
  unitMode: z.enum(["pack", "base"]).default("pack"),
  mode: z.enum(["individual", "daily_total"]).default("individual"),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  reason: z.string().max(300).optional().default(""),
  idempotencyKey: z.string().min(4).max(120).optional(),
});

router.post(
  "/",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: saleSchema }),
  async (req, res, next) => {
    try {
      const result = await postSale({
        ...req.validatedBody,
        actor: req.user,
      });
      return res.status(result.alreadyPosted ? 200 : 201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

router.get("/today", requireAuth, async (req, res, next) => {
  try {
    const date = req.query.date ? String(req.query.date) : getIstDateString();
    const movements = await StockMovement.find({
      businessDate: date,
      type: { $in: ["sale", "sale_daily_total"] },
    })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate("itemId", "code name baseUnit packSizeLabel")
      .populate("batchId", "batchNumber batchKey")
      .lean();

    const reversedIds = new Set(
      (
        await StockMovement.find({
          type: "reversal",
          reversesMovementId: { $in: movements.map((m) => m._id) },
        })
          .select("reversesMovementId")
          .lean()
      ).map((r) => String(r.reversesMovementId)),
    );

    const totalPaise = movements.reduce(
      (sum, m) => (reversedIds.has(String(m._id)) ? sum : sum + (m.sellingTotalPaise || 0)),
      0,
    );

    return res.json({
      businessDate: date,
      totalPaise,
      count: movements.length,
      sales: movements.map((m) => ({
        id: String(m._id),
        type: m.type,
        itemId: String(m.itemId?._id || ""),
        itemCode: m.itemId?.code || "",
        itemName: m.itemId?.name || "",
        baseUnit: m.itemId?.baseUnit || "",
        batchNumber: m.batchId?.batchNumber || m.batchId?.batchKey || "",
        unitLabel: m.unitLabel,
        unitQty: m.unitQty,
        qtyBase: Math.abs(m.qtyDeltaBase),
        sellingTotalPaise: m.sellingTotalPaise,
        actorName: m.actorName,
        reason: m.reason,
        createdAt: m.createdAt,
        isReversed: reversedIds.has(String(m._id)),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/day-total/:itemId", requireAuth, async (req, res, next) => {
  try {
    const date = req.query.date ? String(req.query.date) : getIstDateString();
    const moves = await StockMovement.find({
      itemId: req.params.itemId,
      businessDate: date,
      type: { $in: ["sale", "sale_daily_total"] },
    }).lean();

    const reversals = await StockMovement.find({
      type: "reversal",
      reversesMovementId: { $in: moves.map((m) => m._id) },
    })
      .select("reversesMovementId")
      .lean();
    const reversedSet = new Set(reversals.map((r) => String(r.reversesMovementId)));

    const activeMoves = moves.filter((m) => !reversedSet.has(String(m._id)));
    const alreadySoldBase = activeMoves.reduce((sum, m) => sum + Math.abs(m.qtyDeltaBase), 0);
    const hasDailyTotal = activeMoves.some((m) => m.type === "sale_daily_total");
    const hasIndividual = activeMoves.some((m) => m.type === "sale");

    return res.json({
      businessDate: date,
      itemId: req.params.itemId,
      alreadySoldBase,
      entryCount: activeMoves.length,
      hasDailyTotal,
      hasIndividual,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
