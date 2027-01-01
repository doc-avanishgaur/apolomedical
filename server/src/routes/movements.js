import { Router } from "express";
import { z } from "zod";
import { MOVEMENT_TYPES, StockMovement } from "../models/StockMovement.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import { postAdjustment, reverseMovement } from "../services/stockService.js";

const router = Router();

const listQuerySchema = z.object({
  itemId: z.string().optional(),
  type: z.enum(["all", ...MOVEMENT_TYPES]).optional().default("all"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

const adjustmentSchema = z.object({
  itemId: z.string().min(1),
  batchId: z.string().min(1),
  type: z.enum([
    "return_in",
    "damage",
    "expiry_removal",
    "adjustment_in",
    "adjustment_out",
  ]),
  quantity: z.number().int().min(1).max(100000),
  unitMode: z.enum(["pack", "base"]).default("base"),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  reason: z.string().min(3).max(400),
});

const reverseSchema = z.object({
  reason: z.string().min(3).max(400),
});

router.get("/movements", requireAuth, validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const { itemId, type, date, page, limit } = req.validatedQuery;
    const query = {};
    if (itemId) query.itemId = itemId;
    if (type !== "all") query.type = type;
    if (date) query.businessDate = date;

    const [total, movements] = await Promise.all([
      StockMovement.countDocuments(query),
      StockMovement.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("itemId", "code name baseUnit")
        .populate("batchId", "batchNumber batchKey")
        .lean(),
    ]);

    const reversals = await StockMovement.find({
      type: "reversal",
      reversesMovementId: { $in: movements.map((m) => m._id) },
    })
      .select("reversesMovementId")
      .lean();
    const reversedSet = new Set(reversals.map((r) => String(r.reversesMovementId)));

    return res.json({
      movements: movements.map((m) => ({
        ...m,
        id: String(m._id),
        itemCode: m.itemId?.code || "",
        itemName: m.itemId?.name || "",
        baseUnit: m.itemId?.baseUnit || "",
        batchLabel: m.batchId?.batchNumber || m.batchId?.batchKey || "",
        isReversed: reversedSet.has(String(m._id)),
      })),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/movements/:id/reverse",
  requireAuth,
  requireCsrf,
  requireRole("owner", "pharmacist", "staff"),
  validate({ body: reverseSchema }),
  async (req, res, next) => {
    try {
      const result = await reverseMovement({
        movementId: req.params.id,
        reason: req.validatedBody.reason,
        actor: req.user,
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/adjustments",
  requireAuth,
  requireCsrf,
  requireRole("owner", "pharmacist", "staff"),
  validate({ body: adjustmentSchema }),
  async (req, res, next) => {
    try {
      const result = await postAdjustment({
        ...req.validatedBody,
        actor: req.user,
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
