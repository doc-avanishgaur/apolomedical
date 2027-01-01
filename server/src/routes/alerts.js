import { Router } from "express";
import { Item } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { requireAuth } from "../middleware/auth.js";
import { daysUntilExpiry, isBatchExpired } from "../utils/dates.js";

const router = Router();

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const now = new Date();
    const [items, batches] = await Promise.all([
      Item.find({ active: true }).sort({ name: 1 }).lean(),
      Batch.find({ qtyBase: { $gt: 0 } })
        .populate("itemId", "code name baseUnit packSizeLabel")
        .lean(),
    ]);

    const lowStock = items
      .filter((i) => i.cachedQtyBase > 0 && i.reorderLevel > 0 && i.cachedQtyBase <= i.reorderLevel)
      .map((i) => ({
        id: String(i._id),
        code: i.code,
        name: i.name,
        cachedQtyBase: i.cachedQtyBase,
        reorderLevel: i.reorderLevel,
        baseUnit: i.baseUnit,
      }));

    const outOfStock = items
      .filter((i) => i.cachedQtyBase <= 0)
      .map((i) => ({
        id: String(i._id),
        code: i.code,
        name: i.name,
        cachedQtyBase: i.cachedQtyBase,
        baseUnit: i.baseUnit,
      }));

    const unverifiedRx = items
      .filter((i) => !i.rxVerified)
      .map((i) => ({
        id: String(i._id),
        code: i.code,
        name: i.name,
        status: i.status,
      }));

    const expiry30 = [];
    const expiry60 = [];
    const expiry90 = [];
    const expired = [];
    const reviewLots = [];
    const quarantinedLots = [];

    for (const b of batches) {
      const entry = {
        batchId: String(b._id),
        itemId: String(b.itemId?._id || ""),
        itemCode: b.itemId?.code || "",
        itemName: b.itemId?.name || "",
        baseUnit: b.itemId?.baseUnit || "",
        batchNumber: b.batchNumber || b.batchKey,
        expiryMonth: b.expiryMonth,
        expiryYear: b.expiryYear,
        qtyBase: b.qtyBase,
        status: b.status,
        daysToExpiry: daysUntilExpiry(b, now),
      };

      if (b.status === "review") reviewLots.push(entry);
      if (b.status === "quarantined") quarantinedLots.push(entry);
      if (b.status === "expired" || isBatchExpired(b, now)) {
        expired.push(entry);
        continue;
      }
      if (entry.daysToExpiry !== null && entry.daysToExpiry >= 0) {
        if (entry.daysToExpiry <= 30) expiry30.push(entry);
        if (entry.daysToExpiry <= 60) expiry60.push(entry);
        if (entry.daysToExpiry <= 90) expiry90.push(entry);
      }
    }

    return res.json({
      lowStock,
      outOfStock,
      unverifiedRx,
      expiry30,
      expiry60,
      expiry90,
      expired,
      reviewLots,
      quarantinedLots,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
