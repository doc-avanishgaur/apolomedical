import { Item } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { StockMovement } from "../models/StockMovement.js";
import { PurchaseDraft } from "../models/PurchaseDraft.js";
import { daysUntilExpiry, getIstDateString, isBatchExpired } from "../utils/dates.js";

export async function getDashboardMetrics(now = new Date()) {
  const today = getIstDateString(now);

  const [items, batches, todaySalesAgg, billsAwaitingReview, unverifiedRxCount] =
    await Promise.all([
      Item.find({ active: true }).select("cachedQtyBase reorderLevel status rxVerified").lean(),
      Batch.find({ qtyBase: { $gt: 0 } })
        .select("expiryMonth expiryYear expiryDate expiryNotApplicable status qtyBase")
        .lean(),
      StockMovement.aggregate([
        {
          $match: {
            businessDate: today,
            type: { $in: ["sale", "sale_daily_total"] },
          },
        },
        {
          $group: {
            _id: null,
            saleCount: { $sum: 1 },
            qtyBaseSold: { $sum: { $abs: "$qtyDeltaBase" } },
            salesPaise: { $sum: { $ifNull: ["$sellingTotalPaise", 0] } },
          },
        },
      ]),
      PurchaseDraft.countDocuments({ status: { $in: ["draft", "needs_review"] } }),
      Item.countDocuments({ active: true, rxVerified: false }),
    ]);

  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const item of items) {
    if (item.cachedQtyBase <= 0) {
      outOfStockCount++;
    } else if (item.reorderLevel > 0 && item.cachedQtyBase <= item.reorderLevel) {
      lowStockCount++;
    }
  }

  let expiry30 = 0;
  let expiry60 = 0;
  let expiry90 = 0;
  let expiredLots = 0;
  let reviewLots = 0;
  let quarantinedLots = 0;

  for (const batch of batches) {
    if (batch.status === "review") reviewLots++;
    if (batch.status === "quarantined") quarantinedLots++;
    if (batch.status === "expired" || isBatchExpired(batch, now)) {
      expiredLots++;
      continue;
    }
    const days = daysUntilExpiry(batch, now);
    if (days !== null && days >= 0) {
      if (days <= 30) expiry30++;
      if (days <= 60) expiry60++;
      if (days <= 90) expiry90++;
    }
  }

  const salesSummary = todaySalesAgg[0] || {
    saleCount: 0,
    qtyBaseSold: 0,
    salesPaise: 0,
  };

  return {
    businessDate: today,
    stockItems: items.length,
    lowStock: lowStockCount,
    outOfStock: outOfStockCount,
    upcomingExpiry: expiry90,
    expiryBreakdown: { d30: expiry30, d60: expiry60, d90: expiry90, expired: expiredLots },
    salesToday: {
      count: salesSummary.saleCount,
      qtyBase: salesSummary.qtyBaseSold,
      totalPaise: salesSummary.salesPaise,
    },
    billsAwaitingReview,
    reviewLots,
    quarantinedLots,
    unverifiedRxCount,
  };
}
