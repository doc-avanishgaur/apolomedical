import mongoose from "mongoose";
import { Item } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { StockMovement } from "../models/StockMovement.js";
import { PurchaseDraft } from "../models/PurchaseDraft.js";
import { getIstDateString, isBatchExpired, isOnOrBeforeDate, expiryToEndDate } from "../utils/dates.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { assertPriceNotAboveMrp, resolvePackPricing } from "./pricingService.js";
import { getOrCreateSettings, touchStockUpdatedAt } from "./settingsService.js";
import { recordAudit } from "./auditService.js";

function normalizeBatchKey(batchNumber, fallback = null) {
  if (batchNumber && String(batchNumber).trim()) {
    return String(batchNumber).trim().toUpperCase();
  }
  return fallback;
}

/**
 * Convert a requested unit quantity (in either 'pack' or 'base') to base units.
 */
export function toBaseUnits(item, quantity, unitMode = "pack", explicitUnitsPerPack = null) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw badRequest("Quantity must be a positive whole number.", "INVALID_QUANTITY");
  }
  if (unitMode === "base") {
    return { qtyBase: quantity, unitLabel: item.baseUnit, unitsPerUnit: 1 };
  }
  const factor = explicitUnitsPerPack ?? item.unitsPerPack ?? 1;
  if (!Number.isInteger(factor) || factor < 1) {
    throw badRequest("unitsPerPack must be a positive whole number.", "INVALID_UNIT_CONVERSION");
  }
  return {
    qtyBase: quantity * factor,
    unitLabel: item.packUnitLabel || "pack",
    unitsPerUnit: factor,
  };
}

/**
 * Return eligible active batches for an item ordered FEFO (earliest expiry first).
 * Excludes expired, quarantined, and unverified/review batches.
 */
export async function getEligibleBatchesFefo(itemId, now = new Date()) {
  const batches = await Batch.find({
    itemId,
    status: "active",
    qtyBase: { $gt: 0 },
  }).lean();

  return batches
    .filter((b) => !isBatchExpired(b, now))
    .sort((a, b) => {
      if (a.expiryNotApplicable && b.expiryNotApplicable) return 0;
      if (a.expiryNotApplicable) return 1;
      if (b.expiryNotApplicable) return -1;
      const tA = a.expiryDate ? new Date(a.expiryDate).getTime() : Number.MAX_SAFE_INTEGER;
      const tB = b.expiryDate ? new Date(b.expiryDate).getTime() : Number.MAX_SAFE_INTEGER;
      return tA - tB;
    });
}

/**
 * Post an opening balance entry for a product and batch inside a MongoDB transaction.
 * - Blocks duplicate openings for the same (itemId, batchKey).
 * - Missing/null quantity means unknown (caller skips it).
 * - Zero means counted & out of stock (records batch with qtyBase = 0, no movement needed or flagged).
 */
export async function postOpeningBalance({
  itemId,
  batchNumber,
  expiryMonth = null,
  expiryYear = null,
  expiryNotApplicable = false,
  mrpPaise = null,
  sellingPricePaise = null,
  purchaseCostPaise = null,
  supplier = "",
  quantity,
  unitMode = "pack",
  closingCountDate,
  actor,
  reason = "Opening stock count",
  externalSession = null,
}) {
  if (quantity === null || quantity === undefined) {
    return { status: "skipped_unknown" };
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw badRequest("Opening quantity must be a whole number >= 0.", "INVALID_QUANTITY");
  }
  assertPriceNotAboveMrp(sellingPricePaise, mrpPaise, "Opening selling price");

  const run = async (session) => {
    const item = await Item.findById(itemId).session(session);
    if (!item) throw notFound("Item not found.");

    const batchKey = normalizeBatchKey(batchNumber, `OPENING-${closingCountDate}`);
    const existing = await Batch.findOne({ itemId: item._id, batchKey }).session(session);
    if (existing && existing.openingCounted) {
      throw conflict(
        `Duplicate opening count blocked for ${item.code} batch ${batchKey}.`,
        "DUPLICATE_OPENING",
      );
    }

    const factor = unitMode === "base" ? 1 : item.unitsPerPack || 1;
    const qtyBase = quantity * factor;
    const unitLabel = unitMode === "base" ? item.baseUnit : item.packUnitLabel || "pack";
    const resolvedNotApplicable = Boolean(expiryNotApplicable || item.expiryNotApplicable);
    const hasExpiry = Boolean(expiryMonth && expiryYear);
    const hasBatchName = Boolean(batchNumber && String(batchNumber).trim());
    const needsReview = !hasBatchName || (!hasExpiry && !resolvedNotApplicable);

    const batch = existing || new Batch({ itemId: item._id, batchKey });
    batch.batchNumber = hasBatchName ? String(batchNumber).trim().toUpperCase() : null;
    batch.expiryNotApplicable = resolvedNotApplicable;
    batch.expiryMonth = resolvedNotApplicable ? null : expiryMonth;
    batch.expiryYear = resolvedNotApplicable ? null : expiryYear;
    if (mrpPaise !== null) batch.mrpPaise = mrpPaise;
    if (sellingPricePaise !== null) batch.sellingPricePaise = sellingPricePaise;
    if (purchaseCostPaise !== null) batch.purchaseCostPaise = purchaseCostPaise;
    if (supplier) batch.supplier = supplier;
    batch.openingCounted = true;
    batch.openingCountDate = closingCountDate;
    batch.status = needsReview
      ? "review"
      : isBatchExpired({ expiryMonth, expiryYear, expiryNotApplicable: resolvedNotApplicable })
        ? "expired"
        : "active";
    batch.qtyBase += qtyBase;
    await batch.save({ session });

    const updatedItem = await Item.findByIdAndUpdate(
      item._id,
      { $inc: { cachedQtyBase: qtyBase } },
      { new: true, session },
    );

    let movement = null;
    if (qtyBase > 0) {
      const idempotencyKey = `opening:${item._id}:${batchKey}:${closingCountDate}`;
      [movement] = await StockMovement.create(
        [
          {
            itemId: item._id,
            batchId: batch._id,
            type: "opening",
            qtyDeltaBase: qtyBase,
            balanceAfterBatchBase: batch.qtyBase,
            balanceAfterItemBase: updatedItem.cachedQtyBase,
            unitLabel,
            unitQty: quantity,
            unitsPerUnit: factor,
            unitPricePaise: purchaseCostPaise,
            mrpPaise,
            businessDate: closingCountDate || getIstDateString(),
            referenceType: "opening_count",
            referenceId: closingCountDate || getIstDateString(),
            actorId: actor._id,
            actorName: actor.name,
            reason,
            idempotencyKey,
          },
        ],
        { session },
      );
    }

    await touchStockUpdatedAt(session);
    await recordAudit({
      actor,
      action: "opening.recorded",
      entityType: "batch",
      entityId: batch._id,
      summary: `Opening balance ${quantity} ${unitLabel} (${qtyBase} ${item.baseUnit}) for ${item.code} batch ${batchKey}${needsReview ? " [review]" : ""}`,
      metadata: { itemId: String(item._id), batchKey, qtyBase, closingCountDate, needsReview },
      session,
    });

    return {
      status: needsReview ? "recorded_for_review" : "recorded",
      batch,
      item: updatedItem,
      movement,
    };
  };

  if (externalSession) {
    return run(externalSession);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await run(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/**
 * Confirm & post a reviewed purchase draft atomically and idempotently.
 * - Repeated confirm with same draft ID / idempotencyKey returns existing result without double-counting.
 * - Purchases dated on or before settings.openingClosingCountDate are recorded as historical (zero stock movement) by default.
 * - Unresolved lines abort the ENTIRE transaction (zero partial changes).
 * - Lines missing batch number or expiry are placed into batch status='review' (cannot be sold or published until pharmacist verifies).
 */
export async function confirmPurchaseDraft({
  draftId,
  idempotencyKey,
  forcePostHistorical = false,
  actor,
}) {
  const session = await mongoose.startSession();
  try {
    let output;
    await session.withTransaction(async () => {
      const draft = await PurchaseDraft.findById(draftId).session(session);
      if (!draft) throw notFound("Purchase draft not found.");

      // Idempotent guard: already posted / historical.
      if (draft.status === "posted" || draft.status === "historical_recorded") {
        output = {
          alreadyPosted: true,
          status: draft.status,
          draft,
          movementsCreated: 0,
        };
        return;
      }
      if (draft.status === "rejected") {
        throw badRequest("Rejected drafts cannot be posted.", "DRAFT_REJECTED");
      }

      if (!draft.lines || draft.lines.length === 0) {
        throw badRequest("Add at least one reviewed item line before confirming.", "EMPTY_PURCHASE");
      }

      const settings = await getOrCreateSettings(session);
      const closingDate = settings.openingClosingCountDate;
      const isHistorical =
        !forcePostHistorical &&
        Boolean(draft.isHistorical || (closingDate && draft.documentDate && isOnOrBeforeDate(draft.documentDate, closingDate)));

      if (isHistorical) {
        draft.status = "historical_recorded";
        draft.isHistorical = true;
        draft.idempotencyKey = idempotencyKey || `purchase:${draft._id}`;
        draft.postedAt = new Date();
        draft.postedBy = actor._id;
        await draft.save({ session });

        await recordAudit({
          actor,
          action: "purchase.historical_recorded",
          entityType: "purchase_draft",
          entityId: draft._id,
          summary: `Historical purchase ${draft.documentNumber || draft._id} recorded with zero stock movement (dated on/before closing count ${closingDate || draft.documentDate}).`,
          metadata: { supplier: draft.supplier, documentDate: draft.documentDate, closingDate },
          session,
        });

        output = {
          alreadyPosted: false,
          status: "historical_recorded",
          draft,
          movementsCreated: 0,
        };
        return;
      }

      const effectiveKey = idempotencyKey || `purchase:${draft._id}`;
      draft.idempotencyKey = effectiveKey;

      const movements = [];
      const createdBatches = [];

      for (const line of draft.lines) {
        if (!line.matchConfirmed) {
          throw badRequest(
            `Line ${line.lineIndex + 1} (${line.description}) requires match confirmation before posting.`,
            "UNCONFIRMED_LINE",
          );
        }
        if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
          throw badRequest(
            `Line ${line.lineIndex + 1} (${line.description}) has an invalid quantity.`,
            "INVALID_LINE_QUANTITY",
          );
        }

        let item = null;
        if (line.createNewItem) {
          const spec = line.newItemSpec || {};
          if (!spec.name || !spec.code) {
            throw badRequest(
              `Line ${line.lineIndex + 1}: new item requires code and name.`,
              "INVALID_NEW_ITEM",
            );
          }
          [item] = await Item.create(
            [
              {
                code: spec.code.toUpperCase().trim(),
                name: spec.name.trim(),
                nameHi: spec.nameHi || "",
                strength: spec.strength || "",
                dosageForm: spec.dosageForm || "",
                category: spec.category || "tablets",
                baseUnit: (spec.baseUnit || "unit").toLowerCase(),
                packUnitLabel: (spec.packUnitLabel || "pack").toLowerCase(),
                unitsPerPack: Math.max(1, Number(spec.unitsPerPack) || 1),
                packSizeLabel: spec.packSizeLabel || line.packSizeLabel || "1 unit",
                mrpPaise: line.mrpPaise ?? null,
                expiryNotApplicable: Boolean(spec.expiryNotApplicable),
                published: false,
                verified: false, // Pharmacist must review before public release!
                status: "review",
                cachedQtyBase: 0,
              },
            ],
            { session },
          );
          line.matchedItemId = item._id;
          line.createNewItem = false;
        } else {
          if (!line.matchedItemId) {
            throw badRequest(
              `Line ${line.lineIndex + 1} (${line.description}) has no matched item.`,
              "MISSING_ITEM_MATCH",
            );
          }
          item = await Item.findById(line.matchedItemId).session(session);
          if (!item) {
            throw notFound(`Line ${line.lineIndex + 1}: matched item not found.`);
          }
        }

        const hasBatchNumber = Boolean(line.batchNumber && line.batchNumber.trim());
        const resolvedNotApplicable = Boolean(line.expiryNotApplicable || item.expiryNotApplicable);
        const hasExpiry = Boolean(line.expiryMonth && line.expiryYear);

        if ((!hasBatchNumber || (!hasExpiry && !resolvedNotApplicable)) && !line.allowReviewLot) {
          throw badRequest(
            `Line ${line.lineIndex + 1} (${line.description}) is missing batch or expiry. Fill them or explicitly mark the lot for pharmacist review.`,
            "MISSING_BATCH_OR_EXPIRY",
          );
        }

        const batchKey = normalizeBatchKey(
          line.batchNumber,
          `REVIEW-${draft._id}-L${line.lineIndex}`,
        );
        const unitMode = line.unitMode === "base" ? "base" : "pack";
        const factor =
          unitMode === "base"
            ? 1
            : Number.isInteger(line.unitsPerPack) && line.unitsPerPack >= 1
              ? line.unitsPerPack
              : item.unitsPerPack || 1;
        const qtyBase = line.quantity * factor;
        const unitLabel = unitMode === "base" ? item.baseUnit : item.packUnitLabel || "pack";

        const isReviewLot = !hasBatchNumber || (!hasExpiry && !resolvedNotApplicable);
        const isExpiredLot =
          !resolvedNotApplicable &&
          hasExpiry &&
          isBatchExpired({
            expiryMonth: line.expiryMonth,
            expiryYear: line.expiryYear,
            expiryNotApplicable: false,
          });

        const lotStatus = isReviewLot ? "review" : isExpiredLot ? "expired" : "active";

        let batch = await Batch.findOne({ itemId: item._id, batchKey }).session(session);
        if (!batch) {
          batch = new Batch({
            itemId: item._id,
            batchNumber: hasBatchNumber ? line.batchNumber.trim().toUpperCase() : null,
            batchKey,
            expiryMonth: resolvedNotApplicable ? null : line.expiryMonth,
            expiryYear: resolvedNotApplicable ? null : line.expiryYear,
            expiryDate:
              resolvedNotApplicable || !hasExpiry
                ? null
                : expiryToEndDate(line.expiryMonth, line.expiryYear),
            expiryNotApplicable: resolvedNotApplicable,
            mrpPaise: line.mrpPaise ?? item.mrpPaise ?? null,
            // Supplier discounts & trade rates stay strictly private — NEVER written to customer selling price.
            purchaseCostPaise: line.tradeRatePaise ?? null,
            supplierDiscountPercent: line.supplierDiscountPercent ?? null,
            tradeRatePaise: line.tradeRatePaise ?? null,
            gstPercent: line.gstPercent ?? null,
            supplier: draft.supplier || "",
            qtyBase: 0,
            status: lotStatus,
            sourcePurchaseId: draft._id,
          });
        } else {
          if (line.mrpPaise !== null && line.mrpPaise !== undefined) {
            batch.mrpPaise = line.mrpPaise;
          }
          if (line.tradeRatePaise !== null && line.tradeRatePaise !== undefined) {
            batch.tradeRatePaise = line.tradeRatePaise;
            batch.purchaseCostPaise = line.tradeRatePaise;
          }
          if (line.supplierDiscountPercent !== null && line.supplierDiscountPercent !== undefined) {
            batch.supplierDiscountPercent = line.supplierDiscountPercent;
          }
          if (line.gstPercent !== null && line.gstPercent !== undefined) {
            batch.gstPercent = line.gstPercent;
          }
          if (draft.supplier) batch.supplier = draft.supplier;
          if (isReviewLot) batch.status = "review";
        }

        batch.qtyBase += qtyBase;
        await batch.save({ session });
        createdBatches.push(batch);

        const updatedItem = await Item.findByIdAndUpdate(
          item._id,
          { $inc: { cachedQtyBase: qtyBase } },
          { new: true, session },
        );

        const movementKey = `${effectiveKey}:line:${line.lineIndex}`;
        const [movement] = await StockMovement.create(
          [
            {
              itemId: item._id,
              batchId: batch._id,
              type: "purchase",
              qtyDeltaBase: qtyBase,
              balanceAfterBatchBase: batch.qtyBase,
              balanceAfterItemBase: updatedItem.cachedQtyBase,
              unitLabel,
              unitQty: line.quantity,
              unitsPerUnit: factor,
              unitPricePaise: line.tradeRatePaise ?? null,
              mrpPaise: line.mrpPaise ?? null,
              businessDate: draft.documentDate || getIstDateString(),
              referenceType: "purchase_draft",
              referenceId: String(draft._id),
              actorId: actor._id,
              actorName: actor.name,
              reason: `Purchase ${draft.documentNumber || "draft"} from ${draft.supplier || "supplier"}${isReviewLot ? " (held for review)" : ""}`,
              idempotencyKey: movementKey,
            },
          ],
          { session },
        );
        movements.push(movement);
      }

      draft.status = "posted";
      draft.postedAt = new Date();
      draft.postedBy = actor._id;
      await draft.save({ session });

      await touchStockUpdatedAt(session);
      await recordAudit({
        actor,
        action: "purchase.posted",
        entityType: "purchase_draft",
        entityId: draft._id,
        summary: `Posted purchase ${draft.documentNumber || draft._id} (${movements.length} lines)`,
        metadata: { supplier: draft.supplier, documentNumber: draft.documentNumber, lineCount: movements.length },
        session,
      });

      output = {
        alreadyPosted: false,
        status: "posted",
        draft,
        movementsCreated: movements.length,
        batches: createdBatches,
      };
    });
    return output;
  } finally {
    await session.endSession();
  }
}

/**
 * Post a sale or end-of-day item total using a MongoDB transaction and conditional
 * atomic stock decrement so concurrent sales competing for the last pack cannot both succeed.
 */
export async function postSale({
  itemId,
  batchId,
  quantity,
  unitMode = "pack",
  mode = "individual", // 'individual' | 'daily_total'
  businessDate = null,
  reason = "",
  idempotencyKey = undefined,
  actor,
}) {
  const effectiveDate = businessDate || getIstDateString();

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      if (idempotencyKey) {
        const existingMove = await StockMovement.findOne({ idempotencyKey }).session(session);
        if (existingMove) {
          const item = await Item.findById(existingMove.itemId).session(session);
          const batch = await Batch.findById(existingMove.batchId).session(session);
          result = {
            alreadyPosted: true,
            movement: existingMove,
            item,
            batch,
          };
          return;
        }
      }

      const item = await Item.findById(itemId).session(session);
      if (!item) throw notFound("Medicine item not found.");

      const batchCheck = await Batch.findOne({ _id: batchId, itemId: item._id }).session(session);
      if (!batchCheck) throw notFound("Batch not found for this item.");

      if (batchCheck.status === "quarantined") {
        throw badRequest("Quarantined batches cannot be sold.", "BATCH_QUARANTINED");
      }
      if (batchCheck.status === "review") {
        throw badRequest("Unverified review lots cannot be sold until pharmacist releases them.", "BATCH_IN_REVIEW");
      }
      if (batchCheck.status === "expired" || isBatchExpired(batchCheck)) {
        throw badRequest("Expired batches cannot be sold.", "BATCH_EXPIRED");
      }

      const { qtyBase, unitLabel, unitsPerUnit } = toBaseUnits(item, quantity, unitMode);
      const settings = await getOrCreateSettings(session);
      const pricing = resolvePackPricing({ item, batch: batchCheck, settings });

      // Conditional atomic decrement prevents negative stock under concurrent requests!
      const updatedBatch = await Batch.findOneAndUpdate(
        {
          _id: batchCheck._id,
          itemId: item._id,
          status: "active",
          qtyBase: { $gte: qtyBase },
        },
        { $inc: { qtyBase: -qtyBase } },
        { new: true, session },
      );

      if (!updatedBatch) {
        throw conflict(
          `Insufficient stock in batch ${batchCheck.batchKey}. Only ${batchCheck.qtyBase} ${item.baseUnit} available.`,
          "INSUFFICIENT_STOCK",
        );
      }

      const updatedItem = await Item.findOneAndUpdate(
        { _id: item._id, cachedQtyBase: { $gte: qtyBase } },
        { $inc: { cachedQtyBase: -qtyBase } },
        { new: true, session },
      );
      if (!updatedItem) {
        throw conflict("Item balance mismatch detected. Please reconcile stock.", "BALANCE_CONFLICT");
      }

      let sellingTotalPaise = null;
      if (pricing.sellingPricePaise !== null) {
        if (unitMode === "pack") {
          sellingTotalPaise = pricing.sellingPricePaise * quantity;
        } else {
          // Prorate pack selling price to base units, rounding once to nearest paisa.
          sellingTotalPaise = Math.round(
            (pricing.sellingPricePaise * quantity) / Math.max(1, item.unitsPerPack || 1),
          );
        }
      }

      const movementType = mode === "daily_total" ? "sale_daily_total" : "sale";
      const [movement] = await StockMovement.create(
        [
          {
            itemId: item._id,
            batchId: updatedBatch._id,
            type: movementType,
            qtyDeltaBase: -qtyBase,
            balanceAfterBatchBase: updatedBatch.qtyBase,
            balanceAfterItemBase: updatedItem.cachedQtyBase,
            unitLabel,
            unitQty: quantity,
            unitsPerUnit,
            unitPricePaise: pricing.sellingPricePaise,
            sellingTotalPaise,
            mrpPaise: pricing.mrpPaise,
            businessDate: effectiveDate,
            referenceType: movementType,
            referenceId: `${effectiveDate}:${item.code}`,
            actorId: actor._id,
            actorName: actor.name,
            reason:
              reason ||
              (mode === "daily_total" ? "End-of-day item total" : "Counter sale"),
            ...(idempotencyKey ? { idempotencyKey } : {}),
          },
        ],
        { session },
      );

      await touchStockUpdatedAt(session);
      await recordAudit({
        actor,
        action: movementType === "sale_daily_total" ? "sale.daily_total" : "sale.recorded",
        entityType: "stock_movement",
        entityId: movement._id,
        summary: `Sold ${quantity} ${unitLabel} (${qtyBase} ${item.baseUnit}) of ${item.code} batch ${updatedBatch.batchKey}`,
        metadata: {
          itemId: String(item._id),
          batchId: String(updatedBatch._id),
          qtyBase,
          sellingTotalPaise,
          mode,
        },
        session,
      });

      result = {
        alreadyPosted: false,
        movement,
        item: updatedItem,
        batch: updatedBatch,
        pricing,
      };
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/**
 * Post stock adjustments (returns, damage, expiry removals, manual corrections).
 */
export async function postAdjustment({
  itemId,
  batchId,
  type, // return_in | damage | expiry_removal | adjustment_in | adjustment_out
  quantity,
  unitMode = "base",
  reason,
  businessDate = null,
  actor,
}) {
  if (!reason || reason.trim().length < 3) {
    throw badRequest("A clear reason is required for every adjustment.", "REASON_REQUIRED");
  }
  const inbound = type === "return_in" || type === "adjustment_in";
  const effectiveDate = businessDate || getIstDateString();

  const session = await mongoose.startSession();
  try {
    let output;
    await session.withTransaction(async () => {
      const item = await Item.findById(itemId).session(session);
      if (!item) throw notFound("Item not found.");
      const { qtyBase, unitLabel, unitsPerUnit } = toBaseUnits(item, quantity, unitMode);
      const delta = inbound ? qtyBase : -qtyBase;

      let updatedBatch;
      let updatedItem;
      if (inbound) {
        updatedBatch = await Batch.findOneAndUpdate(
          { _id: batchId, itemId: item._id },
          { $inc: { qtyBase: qtyBase } },
          { new: true, session },
        );
        if (!updatedBatch) throw notFound("Batch not found.");
        updatedItem = await Item.findByIdAndUpdate(
          item._id,
          { $inc: { cachedQtyBase: qtyBase } },
          { new: true, session },
        );
      } else {
        updatedBatch = await Batch.findOneAndUpdate(
          { _id: batchId, itemId: item._id, qtyBase: { $gte: qtyBase } },
          { $inc: { qtyBase: -qtyBase } },
          { new: true, session },
        );
        if (!updatedBatch) {
          throw conflict("Insufficient batch quantity for this adjustment.", "INSUFFICIENT_STOCK");
        }
        updatedItem = await Item.findOneAndUpdate(
          { _id: item._id, cachedQtyBase: { $gte: qtyBase } },
          { $inc: { cachedQtyBase: -qtyBase } },
          { new: true, session },
        );
        if (!updatedItem) {
          throw conflict("Item balance conflict during adjustment.", "BALANCE_CONFLICT");
        }
      }

      const [movement] = await StockMovement.create(
        [
          {
            itemId: item._id,
            batchId: updatedBatch._id,
            type,
            qtyDeltaBase: delta,
            balanceAfterBatchBase: updatedBatch.qtyBase,
            balanceAfterItemBase: updatedItem.cachedQtyBase,
            unitLabel,
            unitQty: quantity,
            unitsPerUnit,
            businessDate: effectiveDate,
            referenceType: "adjustment",
            referenceId: `${type}:${effectiveDate}`,
            actorId: actor._id,
            actorName: actor.name,
            reason: reason.trim(),
          },
        ],
        { session },
      );

      await touchStockUpdatedAt(session);
      await recordAudit({
        actor,
        action: `stock.${type}`,
        entityType: "stock_movement",
        entityId: movement._id,
        summary: `Adjustment ${type} (${delta > 0 ? "+" : ""}${delta} ${item.baseUnit}) on ${item.code} batch ${updatedBatch.batchKey}: ${reason.trim()}`,
        session,
      });

      output = { movement, item: updatedItem, batch: updatedBatch };
    });
    return output;
  } finally {
    await session.endSession();
  }
}

/**
 * Undo a posted stock movement strictly via an append-only linked reversal movement.
 * Never deletes or edits historical movements.
 */
export async function reverseMovement({ movementId, reason, actor }) {
  if (!reason || reason.trim().length < 3) {
    throw badRequest("Please provide a reason for reversing this movement.", "REASON_REQUIRED");
  }

  const session = await mongoose.startSession();
  try {
    let output;
    await session.withTransaction(async () => {
      const original = await StockMovement.findById(movementId).session(session);
      if (!original) throw notFound("Movement not found.");
      if (original.type === "reversal") {
        throw badRequest("Cannot reverse a reversal movement.", "CANNOT_REVERSE_REVERSAL");
      }

      const existingReversal = await StockMovement.findOne({
        reversesMovementId: original._id,
      }).session(session);
      if (existingReversal) {
        throw conflict("This movement has already been reversed.", "ALREADY_REVERSED");
      }

      const reverseDelta = -original.qtyDeltaBase;
      const item = await Item.findById(original.itemId).session(session);
      if (!item) throw notFound("Item not found.");

      let updatedBatch;
      let updatedItem;
      if (reverseDelta < 0) {
        const needed = Math.abs(reverseDelta);
        updatedBatch = await Batch.findOneAndUpdate(
          { _id: original.batchId, qtyBase: { $gte: needed } },
          { $inc: { qtyBase: reverseDelta } },
          { new: true, session },
        );
        if (!updatedBatch) {
          throw conflict(
            "Cannot reverse because stock from this batch has already been consumed.",
            "INSUFFICIENT_STOCK_FOR_REVERSAL",
          );
        }
        updatedItem = await Item.findOneAndUpdate(
          { _id: original.itemId, cachedQtyBase: { $gte: needed } },
          { $inc: { cachedQtyBase: reverseDelta } },
          { new: true, session },
        );
      } else {
        updatedBatch = await Batch.findByIdAndUpdate(
          original.batchId,
          { $inc: { qtyBase: reverseDelta } },
          { new: true, session },
        );
        updatedItem = await Item.findByIdAndUpdate(
          original.itemId,
          { $inc: { cachedQtyBase: reverseDelta } },
          { new: true, session },
        );
      }

      const [reversal] = await StockMovement.create(
        [
          {
            itemId: original.itemId,
            batchId: original.batchId,
            type: "reversal",
            qtyDeltaBase: reverseDelta,
            balanceAfterBatchBase: updatedBatch.qtyBase,
            balanceAfterItemBase: updatedItem.cachedQtyBase,
            unitLabel: original.unitLabel,
            unitQty: original.unitQty,
            unitsPerUnit: original.unitsPerUnit,
            unitPricePaise: original.unitPricePaise,
            sellingTotalPaise: original.sellingTotalPaise ? -original.sellingTotalPaise : null,
            mrpPaise: original.mrpPaise,
            businessDate: getIstDateString(),
            referenceType: "reversal",
            referenceId: String(original._id),
            reversesMovementId: original._id,
            actorId: actor._id,
            actorName: actor.name,
            reason: reason.trim(),
          },
        ],
        { session },
      );

      await touchStockUpdatedAt(session);
      await recordAudit({
        actor,
        action: "movement.reversed",
        entityType: "stock_movement",
        entityId: reversal._id,
        summary: `Reversed movement ${original._id} (${original.type}) with delta ${reverseDelta > 0 ? "+" : ""}${reverseDelta}`,
        metadata: { originalMovementId: String(original._id), reason: reason.trim() },
        session,
      });

      output = { reversal, original, item: updatedItem, batch: updatedBatch };
    });
    return output;
  } finally {
    await session.endSession();
  }
}

/**
 * Reconcile cached item/batch balances against the append-only movement ledger.
 */
export async function reconcileLedger() {
  const [ledgerByBatch, batches, items] = await Promise.all([
    StockMovement.aggregate([
      { $group: { _id: "$batchId", ledgerQty: { $sum: "$qtyDeltaBase" } } },
    ]),
    Batch.find().lean(),
    Item.find().lean(),
  ]);

  const batchSumMap = new Map(ledgerByBatch.map((r) => [String(r._id), r.ledgerQty]));
  const batchMismatches = [];

  for (const batch of batches) {
    const ledgerQty = batchSumMap.get(String(batch._id)) ?? 0;
    if (ledgerQty !== batch.qtyBase) {
      batchMismatches.push({
        batchId: String(batch._id),
        itemId: String(batch.itemId),
        batchNumber: batch.batchNumber || batch.batchKey,
        cachedQtyBase: batch.qtyBase,
        ledgerQtyBase: ledgerQty,
        drift: batch.qtyBase - ledgerQty,
      });
    }
  }

  const itemBatchSums = new Map();
  for (const b of batches) {
    const key = String(b.itemId);
    itemBatchSums.set(key, (itemBatchSums.get(key) ?? 0) + b.qtyBase);
  }

  const itemMismatches = [];
  for (const item of items) {
    const sumBatches = itemBatchSums.get(String(item._id)) ?? 0;
    if (sumBatches !== item.cachedQtyBase) {
      itemMismatches.push({
        itemId: String(item._id),
        code: item.code,
        name: item.name,
        cachedQtyBase: item.cachedQtyBase,
        batchSumBase: sumBatches,
        drift: item.cachedQtyBase - sumBatches,
      });
    }
  }

  return {
    ok: batchMismatches.length === 0 && itemMismatches.length === 0,
    checkedBatches: batches.length,
    checkedItems: items.length,
    batchMismatches,
    itemMismatches,
  };
}
