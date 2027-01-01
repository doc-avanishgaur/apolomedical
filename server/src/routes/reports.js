import { Router } from "express";
import { Item } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { StockMovement } from "../models/StockMovement.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getIstDateString, expiryLabel } from "../utils/dates.js";
import { toCsvBuffer } from "../utils/csv.js";
import { reconcileLedger } from "../services/stockService.js";

const router = Router();

router.get("/summary", requireAuth, async (req, res, next) => {
  try {
    const isOwner = req.user.roles.includes("owner");
    const days = Math.min(90, Math.max(1, Number(req.query.days) || 30));

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffIso = getIstDateString(cutoff);

    const [salesByDate, items, batches] = await Promise.all([
      StockMovement.aggregate([
        {
          $match: {
            businessDate: { $gte: cutoffIso },
            type: { $in: ["sale", "sale_daily_total"] },
          },
        },
        {
          $group: {
            _id: "$businessDate",
            entries: { $sum: 1 },
            qtyBase: { $sum: { $abs: "$qtyDeltaBase" } },
            salesPaise: { $sum: { $ifNull: ["$sellingTotalPaise", 0] } },
          },
        },
        { $sort: { _id: -1 } },
      ]),
      Item.find({ active: true }).lean(),
      Batch.find({ qtyBase: { $gt: 0 } }).lean(),
    ]);

    let totalMrpValuationPaise = 0;
    let totalCostValuationPaise = 0;
    const itemMap = new Map(items.map((i) => [String(i._id), i]));

    for (const b of batches) {
      const item = itemMap.get(String(b.itemId));
      const factor = Math.max(1, item?.unitsPerPack || 1);
      if (b.mrpPaise !== null && b.mrpPaise !== undefined) {
        totalMrpValuationPaise += Math.round((b.mrpPaise * b.qtyBase) / factor);
      }
      if (isOwner && b.purchaseCostPaise !== null && b.purchaseCostPaise !== undefined) {
        totalCostValuationPaise += Math.round((b.purchaseCostPaise * b.qtyBase) / factor);
      }
    }

    return res.json({
      days,
      salesByDate: salesByDate.map((r) => ({
        date: r._id,
        entries: r.entries,
        qtyBase: r.qtyBase,
        salesPaise: r.salesPaise,
      })),
      inventory: {
        totalItems: items.length,
        activeBatches: batches.filter((b) => b.status === "active").length,
        mrpValuationPaise: totalMrpValuationPaise,
        ...(isOwner ? { costValuationPaise: totalCostValuationPaise } : {}),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get("/reconcile", requireAuth, requireRole("owner", "pharmacist"), async (_req, res, next) => {
  try {
    const result = await reconcileLedger();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get("/export", requireAuth, async (req, res, next) => {
  try {
    const type = String(req.query.type || "stock");
    const isOwner = req.user.roles.includes("owner");
    const today = getIstDateString();

    if (type === "movements") {
      const moves = await StockMovement.find()
        .sort({ createdAt: -1 })
        .limit(2000)
        .populate("itemId", "code name baseUnit")
        .populate("batchId", "batchNumber batchKey")
        .lean();
      const columns = [
        "Date",
        "Type",
        "Item Code",
        "Item Name",
        "Batch",
        "Delta (Base)",
        "Unit",
        "Unit Qty",
        "Selling Total (INR)",
        "Actor",
        "Reason",
      ];
      const rows = moves.map((m) => [
        m.businessDate,
        m.type,
        m.itemId?.code || "",
        m.itemId?.name || "",
        m.batchId?.batchNumber || m.batchId?.batchKey || "",
        m.qtyDeltaBase,
        m.unitLabel,
        m.unitQty,
        m.sellingTotalPaise !== null ? (m.sellingTotalPaise / 100).toFixed(2) : "",
        m.actorName,
        m.reason,
      ]);
      const buf = toCsvBuffer(columns, rows);
      res.setHeader("Content-Type", "text/csv;charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="bloom-movements-${today}.csv"`);
      return res.send(buf);
    }

    const [items, batches] = await Promise.all([
      Item.find({ active: true }).sort({ name: 1 }).lean(),
      Batch.find().lean(),
    ]);
    const itemMap = new Map(items.map((i) => [String(i._id), i]));
    const columns = [
      "Code",
      "Name",
      "Category",
      "Batch",
      "Expiry",
      "Qty (Base)",
      "Base Unit",
      "Status",
      "MRP (INR)",
      ...(isOwner ? ["Purchase Cost (INR)", "Supplier"] : []),
      "Schedule",
      "NRx",
      "Verified",
    ];
    const rows = batches.map((b) => {
      const item = itemMap.get(String(b.itemId));
      return [
        item?.code || "",
        item?.name || "",
        item?.category || "",
        b.batchNumber || b.batchKey,
        expiryLabel(b.expiryMonth, b.expiryYear, b.expiryNotApplicable),
        b.qtyBase,
        item?.baseUnit || "",
        b.status,
        b.mrpPaise !== null ? (b.mrpPaise / 100).toFixed(2) : "",
        ...(isOwner
          ? [
              b.purchaseCostPaise !== null ? (b.purchaseCostPaise / 100).toFixed(2) : "",
              b.supplier || "",
            ]
          : []),
        item?.schedule || "",
        item?.nrx ? "Yes" : "No",
        item?.rxVerified ? "Yes" : "No",
      ];
    });
    const buf = toCsvBuffer(columns, rows);
    res.setHeader("Content-Type", "text/csv;charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="bloom-stock-${today}.csv"`);
    return res.send(buf);
  } catch (err) {
    return next(err);
  }
});

export default router;
