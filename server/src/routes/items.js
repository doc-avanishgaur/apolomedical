import { Router } from "express";
import { z } from "zod";
import { CATEGORIES, Item, PRICE_GROUPS, SCHEDULES } from "../models/Item.js";
import { Batch } from "../models/Batch.js";
import { StockMovement } from "../models/StockMovement.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import { badRequest, conflict, notFound } from "../utils/errors.js";
import { daysUntilExpiry, isBatchExpired, normalizeSearchText } from "../utils/dates.js";
import { assertPriceNotAboveMrp, resolvePackPricing } from "../services/pricingService.js";
import { getOrCreateSettings, touchStockUpdatedAt } from "../services/settingsService.js";
import { getEligibleBatchesFefo } from "../services/stockService.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

const itemCreateSchema = z.object({
  code: z.string().min(1).max(60),
  name: z.string().min(1).max(180),
  nameHi: z.string().max(180).optional().default(""),
  strength: z.string().max(80).optional().default(""),
  dosageForm: z.string().max(80).optional().default(""),
  manufacturer: z.string().max(140).optional().default(""),
  category: z.enum(CATEGORIES).default("tablets"),
  packSizeLabel: z.string().min(1).max(80).default("1 unit"),
  packSizeLabelHi: z.string().max(80).optional().default(""),
  baseUnit: z.string().min(1).max(40).default("unit"),
  packUnitLabel: z.string().min(1).max(40).default("unit"),
  unitsPerPack: z.number().int().min(1).max(10000).default(1),
  reorderLevel: z.number().int().min(0).max(1000000).default(0),
  priceGroup: z.enum(PRICE_GROUPS).default("none"),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  manualPricePaise: z.number().int().min(0).nullable().optional(),
  manualPriceOverrideReason: z.string().max(300).optional().default(""),
  expiryNotApplicable: z.boolean().optional().default(false),
  published: z.boolean().optional().default(false),
});

const itemUpdateSchema = itemCreateSchema.partial();

const rxVerifySchema = z.object({
  schedule: z.enum(SCHEDULES),
  nrx: z.boolean(),
  expiryNotApplicable: z.boolean().optional(),
  verified: z.boolean().optional().default(true),
  published: z.boolean().optional(),
});

const batchVerifySchema = z.object({
  status: z.enum(["active", "quarantined", "review", "expired"]),
  batchNumber: z.string().max(80).optional(),
  expiryMonth: z.number().int().min(1).max(12).nullable().optional(),
  expiryYear: z.number().int().min(2000).max(2100).nullable().optional(),
  expiryNotApplicable: z.boolean().optional(),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  sellingPricePaise: z.number().int().min(0).nullable().optional(),
  manualPriceOverrideReason: z.string().max(300).optional(),
  notes: z.string().max(400).optional(),
});

const listQuerySchema = z.object({
  q: z.string().max(120).optional().default(""),
  category: z.enum(["all", ...CATEGORIES]).optional().default("all"),
  filter: z
    .enum(["all", "low", "out", "expiring", "review", "unverified", "published"])
    .optional()
    .default("all"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

router.get("/", requireAuth, validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const { q, category, filter, page, limit } = req.validatedQuery;
    const settings = await getOrCreateSettings();

    const mongoQuery = { active: true };
    if (category !== "all") mongoQuery.category = category;
    if (filter === "out") mongoQuery.cachedQtyBase = { $lte: 0 };
    if (filter === "unverified") mongoQuery.rxVerified = false;
    if (filter === "published") mongoQuery.published = true;
    if (filter === "review") mongoQuery.status = "review";
    if (q.trim()) {
      mongoQuery.normalizedName = { $regex: normalizeSearchText(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }

    let items = await Item.find(mongoQuery).sort({ name: 1 }).lean();

    if (filter === "low") {
      items = items.filter((i) => i.cachedQtyBase > 0 && i.reorderLevel > 0 && i.cachedQtyBase <= i.reorderLevel);
    }
    if (filter === "expiring") {
      const allBatches = await Batch.find({ qtyBase: { $gt: 0 }, status: "active" }).lean();
      const expiringItemIds = new Set();
      for (const b of allBatches) {
        const d = daysUntilExpiry(b);
        if (d !== null && d >= 0 && d <= 90) expiringItemIds.add(String(b.itemId));
      }
      items = items.filter((i) => expiringItemIds.has(String(i._id)));
    }
    if (filter === "review") {
      const reviewBatches = await Batch.find({ status: "review" }).select("itemId").lean();
      const reviewIds = new Set(reviewBatches.map((b) => String(b.itemId)));
      const reviewItems = await Item.find({ active: true, _id: { $in: [...reviewIds] } }).lean();
      const seen = new Set(items.map((i) => String(i._id)));
      for (const ri of reviewItems) {
        if (!seen.has(String(ri._id))) items.push(ri);
      }
    }

    const total = items.length;
    const paged = items.slice((page - 1) * limit, page * limit);
    const pagedIds = paged.map((i) => i._id);
    const batches = await Batch.find({ itemId: { $in: pagedIds }, qtyBase: { $gt: 0 } })
      .select("itemId status expiryMonth expiryYear expiryDate expiryNotApplicable qtyBase mrpPaise sellingPricePaise")
      .lean();

    const batchInfoByItem = new Map();
    for (const b of batches) {
      const key = String(b.itemId);
      const list = batchInfoByItem.get(key) || [];
      list.push(b);
      batchInfoByItem.set(key, list);
    }

    const results = paged.map((item) => {
      const itemBatches = batchInfoByItem.get(String(item._id)) || [];
      const pricing = resolvePackPricing({ item, batch: itemBatches[0] || null, settings });
      const hasReviewLot = itemBatches.some((b) => b.status === "review");
      const hasExpiredLot = itemBatches.some((b) => b.status === "expired" || isBatchExpired(b));
      const nearestDays = itemBatches
        .filter((b) => b.status === "active")
        .map((b) => daysUntilExpiry(b))
        .filter((d) => d !== null && d >= 0)
        .sort((a, b) => a - b)[0] ?? null;

      return {
        ...item,
        id: String(item._id),
        pricing,
        hasReviewLot,
        hasExpiredLot,
        nearestExpiryDays: nearestDays,
        batchCount: itemBatches.length,
      };
    });

    return res.json({
      items: results,
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: itemCreateSchema }),
  async (req, res, next) => {
    try {
      const data = req.validatedBody;
      const isOwner = req.user.roles.includes("owner");

      if ((data.manualPricePaise !== undefined || data.priceGroup !== "none") && !isOwner) {
        // Staff can create items with default manual price unset; pricing rules belong to owner.
        data.priceGroup = "none";
      }
      assertPriceNotAboveMrp(data.manualPricePaise, data.mrpPaise, "Manual selling price");

      const exists = await Item.findOne({ code: data.code.toUpperCase().trim() });
      if (exists) {
        return next(conflict(`Item code ${data.code.toUpperCase()} already exists.`));
      }

      const item = await Item.create({
        ...data,
        code: data.code.toUpperCase().trim(),
        // Never allow auto-verification or auto-publishing before pharmacist review.
        verified: false,
        rxVerified: false,
        published: false,
        status: "review",
      });

      await recordAudit({
        actor: req.user,
        action: "item.created",
        entityType: "item",
        entityId: item._id,
        summary: `Created item ${item.code} (${item.name})`,
      });

      return res.status(201).json({ item: { ...item.toObject(), id: String(item._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).lean();
    if (!item) return next(notFound("Item not found."));

    const [settings, batches, eligibleFefo, movements] = await Promise.all([
      getOrCreateSettings(),
      Batch.find({ itemId: item._id }).sort({ createdAt: -1 }).lean(),
      getEligibleBatchesFefo(item._id),
      StockMovement.find({ itemId: item._id })
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("batchId", "batchNumber batchKey")
        .lean(),
    ]);

    const reversedIds = new Set(
      movements
        .filter((m) => m.reversesMovementId)
        .map((m) => String(m.reversesMovementId)),
    );

    return res.json({
      item: {
        ...item,
        id: String(item._id),
        pricing: resolvePackPricing({ item, batch: eligibleFefo[0] || null, settings }),
      },
      batches: batches.map((b) => ({
        ...b,
        id: String(b._id),
        isExpired: isBatchExpired(b),
        daysToExpiry: daysUntilExpiry(b),
        eligibleForSale: b.status === "active" && b.qtyBase > 0 && !isBatchExpired(b),
        pricing: resolvePackPricing({ item, batch: b, settings }),
      })),
      eligibleBatchOrder: eligibleFefo.map((b) => String(b._id)),
      movements: movements.map((m) => ({
        ...m,
        id: String(m._id),
        batchLabel: m.batchId?.batchNumber || m.batchId?.batchKey || "",
        isReversed: reversedIds.has(String(m._id)),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/:id",
  requireAuth,
  requireCsrf,
  requireRole("owner", "pharmacist", "staff"),
  validate({ body: itemUpdateSchema }),
  async (req, res, next) => {
    try {
      const item = await Item.findById(req.params.id);
      if (!item) return next(notFound("Item not found."));

      const data = req.validatedBody;
      const isOwner = req.user.roles.includes("owner");
      const isPharmacist = req.user.roles.includes("pharmacist");

      if (
        (data.priceGroup !== undefined || data.manualPricePaise !== undefined) &&
        !isOwner
      ) {
        return next(
          badRequest("Only the owner can change pricing rules or manual price overrides."),
        );
      }

      if (data.published === true && (!item.verified || !item.rxVerified)) {
        return next(
          badRequest(
            "Pharmacist must verify this item and its prescription markings before publishing.",
            "VERIFICATION_REQUIRED",
          ),
        );
      }

      const nextMrp = data.mrpPaise !== undefined ? data.mrpPaise : item.mrpPaise;
      const nextManual =
        data.manualPricePaise !== undefined ? data.manualPricePaise : item.manualPricePaise;
      assertPriceNotAboveMrp(nextManual, nextMrp, "Manual selling price");

      const priceOverrideChanged =
        data.manualPricePaise !== undefined && data.manualPricePaise !== item.manualPricePaise;

      if (data.expiryNotApplicable !== undefined && !isPharmacist && !isOwner) {
        return next(badRequest("Only owner or pharmacist can mark expiry as not applicable."));
      }

      Object.assign(item, data);
      if (data.expiryNotApplicable !== undefined) {
        item.expirySettingReviewedBy = req.user._id;
      }
      await item.save();
      await touchStockUpdatedAt();

      await recordAudit({
        actor: req.user,
        action: priceOverrideChanged ? "item.manual_price_override" : "item.updated",
        entityType: "item",
        entityId: item._id,
        summary: priceOverrideChanged
          ? `Manual selling price override on ${item.code} set to ${data.manualPricePaise === null ? "cleared" : `₹${(data.manualPricePaise / 100).toFixed(2)}`} (${data.manualPriceOverrideReason || "no reason"})`
          : `Updated item ${item.code}`,
      });

      return res.json({ item: { ...item.toObject(), id: String(item._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

// Pharmacist-only prescription verification & publication release
router.post(
  "/:id/rx-verify",
  requireAuth,
  requireCsrf,
  requireRole("pharmacist"),
  validate({ body: rxVerifySchema }),
  async (req, res, next) => {
    try {
      const item = await Item.findById(req.params.id);
      if (!item) return next(notFound("Item not found."));

      const { schedule, nrx, expiryNotApplicable, verified, published } = req.validatedBody;
      item.schedule = schedule;
      item.nrx = nrx;
      item.rxVerified = verified;
      item.rxVerifiedBy = req.user._id;
      item.rxVerifiedAt = new Date();
      item.verified = verified;
      if (verified && item.status === "review") {
        item.status = "active";
      }
      if (expiryNotApplicable !== undefined) {
        item.expiryNotApplicable = expiryNotApplicable;
        item.expirySettingReviewedBy = req.user._id;
      }
      if (published !== undefined) {
        item.published = verified ? published : false;
      }
      await item.save();
      await touchStockUpdatedAt();

      await recordAudit({
        actor: req.user,
        action: "item.rx_verified",
        entityType: "item",
        entityId: item._id,
        summary: `Pharmacist verified ${item.code}: schedule='${schedule || "none"}', nrx=${nrx}, published=${item.published}`,
      });

      return res.json({ item: { ...item.toObject(), id: String(item._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

// Pharmacist or owner batch verification / quarantine / pricing override
router.patch(
  "/batches/:batchId",
  requireAuth,
  requireCsrf,
  requireRole("pharmacist", "owner"),
  validate({ body: batchVerifySchema }),
  async (req, res, next) => {
    try {
      const batch = await Batch.findById(req.params.batchId);
      if (!batch) return next(notFound("Batch not found."));

      const data = req.validatedBody;
      const isPharmacist = req.user.roles.includes("pharmacist");
      const isOwner = req.user.roles.includes("owner");

      if (data.status === "active" && batch.status === "review" && !isPharmacist) {
        return next(
          badRequest("Only a pharmacist can release a reviewed medicine lot.", "PHARMACIST_REQUIRED"),
        );
      }

      if (
        (data.sellingPricePaise !== undefined || data.mrpPaise !== undefined) &&
        !isOwner
      ) {
        return next(badRequest("Only the owner can edit batch MRP or selling price override."));
      }

      const nextMrp = data.mrpPaise !== undefined ? data.mrpPaise : batch.mrpPaise;
      const nextSell =
        data.sellingPricePaise !== undefined ? data.sellingPricePaise : batch.sellingPricePaise;
      assertPriceNotAboveMrp(nextSell, nextMrp, "Batch selling price");

      if (data.batchNumber !== undefined) batch.batchNumber = data.batchNumber.toUpperCase().trim() || null;
      if (data.expiryNotApplicable !== undefined) batch.expiryNotApplicable = data.expiryNotApplicable;
      if (data.expiryMonth !== undefined) batch.expiryMonth = data.expiryMonth;
      if (data.expiryYear !== undefined) batch.expiryYear = data.expiryYear;
      if (data.mrpPaise !== undefined) batch.mrpPaise = data.mrpPaise;
      if (data.sellingPricePaise !== undefined) batch.sellingPricePaise = data.sellingPricePaise;
      if (data.manualPriceOverrideReason !== undefined) {
        batch.manualPriceOverrideReason = data.manualPriceOverrideReason;
      }
      if (data.notes !== undefined) batch.notes = data.notes;

      if (data.status === "active") {
        if (!batch.batchNumber) {
          return next(badRequest("Enter a valid batch number before activating this lot."));
        }
        if (!batch.expiryNotApplicable && (!batch.expiryMonth || !batch.expiryYear)) {
          return next(badRequest("Enter expiry month/year or confirm expiry is not applicable."));
        }
        if (isBatchExpired(batch)) {
          return next(badRequest("Expired lots cannot be set to active."));
        }
        batch.verifiedBy = req.user._id;
        batch.verifiedAt = new Date();
      }
      batch.status = data.status;

      await batch.save();
      await touchStockUpdatedAt();

      await recordAudit({
        actor: req.user,
        action:
          data.sellingPricePaise !== undefined
            ? "batch.manual_price_override"
            : "batch.status_updated",
        entityType: "batch",
        entityId: batch._id,
        summary: `Batch ${batch.batchNumber || batch.batchKey} updated (status=${batch.status})`,
      });

      return res.json({ batch: { ...batch.toObject(), id: String(batch._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
