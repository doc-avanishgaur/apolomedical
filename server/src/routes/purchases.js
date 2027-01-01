import fs from "node:fs/promises";
import { Router } from "express";
import { z } from "zod";
import { PurchaseDraft } from "../models/PurchaseDraft.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import {
  imageUploadMiddleware,
  resolvePrivateImagePath,
  safeDeletePrivateFile,
  validateAndStorePrivateImage,
} from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { conflict, notFound } from "../utils/errors.js";
import { isOnOrBeforeDate } from "../utils/dates.js";
import { extractPurchaseDraftFromImage } from "../ocr/adapter.js";
import { computeDiscrepancies } from "../ocr/parser.js";
import { suggestItemMatches } from "../services/matchingService.js";
import { confirmPurchaseDraft } from "../services/stockService.js";
import { getOrCreateSettings } from "../services/settingsService.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

const lineInputSchema = z.object({
  lineIndex: z.number().int().min(0),
  description: z.string().min(1).max(240),
  matchedItemId: z.string().nullable().optional(),
  matchConfirmed: z.boolean().default(false),
  createNewItem: z.boolean().default(false),
  newItemSpec: z
    .object({
      code: z.string().max(60).optional().default(""),
      name: z.string().max(180).optional().default(""),
      nameHi: z.string().max(180).optional().default(""),
      strength: z.string().max(80).optional().default(""),
      dosageForm: z.string().max(80).optional().default(""),
      category: z.enum(["tablets", "liquids", "first-aid", "devices"]).default("tablets"),
      baseUnit: z.string().max(40).default("unit"),
      packUnitLabel: z.string().max(40).default("pack"),
      unitsPerPack: z.number().int().min(1).default(1),
      packSizeLabel: z.string().max(80).default("1 unit"),
      expiryNotApplicable: z.boolean().default(false),
    })
    .optional(),
  packSizeLabel: z.string().max(80).optional().default(""),
  unitMode: z.enum(["pack", "base"]).default("pack"),
  quantity: z.number().int().min(1).nullable(),
  unitsPerPack: z.number().int().min(1).default(1),
  batchNumber: z.string().max(80).optional().default(""),
  expiryMonth: z.number().int().min(1).max(12).nullable().optional(),
  expiryYear: z.number().int().min(2000).max(2100).nullable().optional(),
  expiryRaw: z.string().max(40).optional().default(""),
  expiryNotApplicable: z.boolean().default(false),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  supplierDiscountPercent: z.number().min(0).max(100).nullable().optional(),
  tradeRatePaise: z.number().int().min(0).nullable().optional(),
  gstPercent: z.number().min(0).max(100).nullable().optional(),
  lineAmountPaise: z.number().int().min(0).nullable().optional(),
  flags: z.array(z.string()).optional().default([]),
  allowReviewLot: z.boolean().default(false),
});

const draftCreateUpdateSchema = z.object({
  documentType: z.enum(["packing_list", "tax_invoice", "register_photo", "manual"]).optional(),
  supplier: z.string().max(180).optional(),
  documentNumber: z.string().max(100).optional(),
  documentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  printedTotals: z
    .object({
      lineCount: z.number().int().min(0).nullable().optional(),
      totalQty: z.number().int().min(0).nullable().optional(),
      totalAmountPaise: z.number().int().min(0).nullable().optional(),
    })
    .optional(),
  lines: z.array(lineInputSchema).max(200).optional(),
  reviewNotes: z.string().max(1000).optional(),
  status: z.enum(["draft", "needs_review", "rejected"]).optional(),
});

const confirmSchema = z.object({
  idempotencyKey: z.string().min(4).max(120).optional(),
  forcePostHistorical: z.boolean().optional().default(false),
});

function buildDocumentIdentityKey(supplier, docNumber, docDate) {
  const s = String(supplier || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const n = String(docNumber || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!n) return undefined;
  return `${s || "unknown"}:${n}:${docDate || "nodate"}`;
}

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const statusFilter = req.query.status ? String(req.query.status) : null;
    const query = statusFilter ? { status: statusFilter } : {};
    const drafts = await PurchaseDraft.find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("createdBy", "name email")
      .populate("postedBy", "name email")
      .lean();
    return res.json({
      drafts: drafts.map((d) => ({ ...d, id: String(d._id) })),
    });
  } catch (err) {
    return next(err);
  }
});

// Upload a bill / register photo privately, run OCR, match candidates, and save draft.
router.post(
  "/upload",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  imageUploadMiddleware,
  async (req, res, next) => {
    let storedFile = null;
    try {
      const rotateDeg = Number(req.body.rotateDeg) || 0;
      const docType = ["packing_list", "tax_invoice", "register_photo"].includes(
        req.body.documentType,
      )
        ? req.body.documentType
        : "packing_list";

      storedFile = await validateAndStorePrivateImage(req.file, rotateDeg);

      // Duplicate photo upload check
      const dupFile = await PurchaseDraft.findOne({
        fileHashSha256: storedFile.fileHashSha256,
      }).lean();
      if (dupFile) {
        await safeDeletePrivateFile(storedFile.filename);
        return next(
          conflict(
            `This exact document image was already uploaded (Draft ${dupFile.documentNumber || dupFile._id}).`,
            "DUPLICATE_DOCUMENT_UPLOAD",
            { existingDraftId: String(dupFile._id) },
          ),
        );
      }

      const ocrOutcome = await extractPurchaseDraftFromImage(
        storedFile.buffer,
        storedFile.mime,
        docType,
      );

      const settings = await getOrCreateSettings();
      const parsed = ocrOutcome.parsed;
      const enrichedLines = [];
      for (const line of parsed.lines) {
        const candidates = await suggestItemMatches(line.description, line.packSizeLabel);
        enrichedLines.push({
          ...line,
          matchedItemId: candidates.length === 1 && candidates[0].score >= 0.75 ? candidates[0].itemId : null,
          matchCandidates: candidates,
          matchConfirmed: false, // Always requires human review confirmation!
        });
      }

      const docIdentity = buildDocumentIdentityKey(
        parsed.supplier,
        parsed.documentNumber,
        parsed.documentDate,
      );
      if (docIdentity) {
        const dupInvoice = await PurchaseDraft.findOne({
          documentIdentityKey: docIdentity,
        }).lean();
        if (dupInvoice) {
          parsed.discrepancies.push(
            `Possible duplicate invoice reference matches existing draft ${dupInvoice._id}.`,
          );
        }
      }

      const isHistorical = Boolean(
        settings.openingClosingCountDate &&
          parsed.documentDate &&
          isOnOrBeforeDate(parsed.documentDate, settings.openingClosingCountDate),
      );

      const draft = await PurchaseDraft.create({
        status: "needs_review",
        documentType: parsed.documentType || docType,
        supplier: parsed.supplier,
        documentNumber: parsed.documentNumber,
        documentDate: parsed.documentDate,
        isHistorical,
        fileHashSha256: storedFile.fileHashSha256,
        ...(docIdentity ? { documentIdentityKey: undefined } : {}), // Assign confirmed identity on edit/confirm to avoid blocking review draft
        imageFilename: storedFile.filename,
        imageMime: storedFile.mime,
        imageWidth: storedFile.width,
        imageHeight: storedFile.height,
        ocrProvider: ocrOutcome.provider,
        ocrRawText: ocrOutcome.rawText,
        ocrConfidence: ocrOutcome.confidence,
        ocrFailed: !ocrOutcome.ok,
        ocrError: ocrOutcome.error,
        printedTotals: parsed.printedTotals,
        lines: enrichedLines,
        discrepancies: parsed.discrepancies,
        createdBy: req.user._id,
      });

      await recordAudit({
        actor: req.user,
        action: "purchase.draft_uploaded",
        entityType: "purchase_draft",
        entityId: draft._id,
        summary: `Uploaded bill image (${docType}, OCR ${ocrOutcome.ok ? "ok" : "manual fallback"}, ${enrichedLines.length} lines extracted).`,
      });

      const safeDraft = draft.toObject();
      delete safeDraft.ocrRawText;
      return res.status(201).json({ draft: { ...safeDraft, id: String(draft._id) } });
    } catch (err) {
      if (storedFile?.filename) {
        await safeDeletePrivateFile(storedFile.filename);
      }
      return next(err);
    }
  },
);

// Create a manual draft (no photo required).
router.post(
  "/",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: draftCreateUpdateSchema }),
  async (req, res, next) => {
    try {
      const data = req.validatedBody;
      const settings = await getOrCreateSettings();
      const docIdentity = buildDocumentIdentityKey(
        data.supplier,
        data.documentNumber,
        data.documentDate,
      );
      if (docIdentity) {
        const dup = await PurchaseDraft.findOne({ documentIdentityKey: docIdentity }).lean();
        if (dup) {
          return next(
            conflict("A purchase with this supplier, document number and date already exists."),
          );
        }
      }

      const lines = data.lines || [];
      const printedTotals = data.printedTotals || {};
      const discrepancies = computeDiscrepancies(lines, printedTotals);
      const isHistorical = Boolean(
        settings.openingClosingCountDate &&
          data.documentDate &&
          isOnOrBeforeDate(data.documentDate, settings.openingClosingCountDate),
      );

      const draft = await PurchaseDraft.create({
        status: data.status || "needs_review",
        documentType: data.documentType || "manual",
        supplier: data.supplier || "",
        documentNumber: data.documentNumber || "",
        documentDate: data.documentDate || null,
        isHistorical,
        ...(docIdentity ? { documentIdentityKey: docIdentity } : {}),
        printedTotals,
        lines,
        discrepancies,
        reviewNotes: data.reviewNotes || "",
        createdBy: req.user._id,
      });

      await recordAudit({
        actor: req.user,
        action: "purchase.draft_created",
        entityType: "purchase_draft",
        entityId: draft._id,
        summary: `Created manual purchase draft (${draft.documentNumber || "no ref"}, ${lines.length} lines).`,
      });

      return res.status(201).json({ draft: { ...draft.toObject(), id: String(draft._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const draft = await PurchaseDraft.findById(req.params.id)
      .select("+ocrRawText")
      .populate("createdBy", "name email")
      .populate("postedBy", "name email")
      .lean();
    if (!draft) return next(notFound("Purchase draft not found."));
    return res.json({ draft: { ...draft, id: String(draft._id) } });
  } catch (err) {
    return next(err);
  }
});

// Serve private uploaded bill image ONLY to authenticated staff/pharmacist/owner.
router.get("/:id/image", requireAuth, async (req, res, next) => {
  try {
    const draft = await PurchaseDraft.findById(req.params.id)
      .select("imageFilename imageMime")
      .lean();
    if (!draft || !draft.imageFilename) return next(notFound("Image not found."));

    const filePath = resolvePrivateImagePath(draft.imageFilename);
    if (!filePath) return next(notFound("Image not found."));
    await fs.access(filePath);
    res.setHeader("Content-Type", draft.imageMime || "image/jpeg");
    res.setHeader("Cache-Control", "private, max-age=300");
    return res.sendFile(filePath);
  } catch {
    return next(notFound("Image file not available."));
  }
});

router.patch(
  "/:id",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: draftCreateUpdateSchema }),
  async (req, res, next) => {
    try {
      const draft = await PurchaseDraft.findById(req.params.id);
      if (!draft) return next(notFound("Purchase draft not found."));
      if (draft.status === "posted" || draft.status === "historical_recorded") {
        return next(conflict("Posted purchases cannot be edited. Use reversal/adjustment."));
      }

      const data = req.validatedBody;
      const settings = await getOrCreateSettings();

      if (data.documentType !== undefined) draft.documentType = data.documentType;
      if (data.supplier !== undefined) draft.supplier = data.supplier;
      if (data.documentNumber !== undefined) draft.documentNumber = data.documentNumber;
      if (data.documentDate !== undefined) draft.documentDate = data.documentDate;
      if (data.printedTotals !== undefined) {
        draft.printedTotals = { ...draft.printedTotals, ...data.printedTotals };
      }
      if (data.lines !== undefined) draft.lines = data.lines;
      if (data.reviewNotes !== undefined) draft.reviewNotes = data.reviewNotes;
      if (data.status !== undefined) draft.status = data.status;

      draft.isHistorical = Boolean(
        settings.openingClosingCountDate &&
          draft.documentDate &&
          isOnOrBeforeDate(draft.documentDate, settings.openingClosingCountDate),
      );
      draft.discrepancies = computeDiscrepancies(draft.lines, draft.printedTotals);

      const docIdentity = buildDocumentIdentityKey(
        draft.supplier,
        draft.documentNumber,
        draft.documentDate,
      );
      if (docIdentity) {
        const dup = await PurchaseDraft.findOne({
          _id: { $ne: draft._id },
          documentIdentityKey: docIdentity,
        }).lean();
        if (dup) {
          return next(
            conflict("Another purchase already uses this supplier, document number and date."),
          );
        }
        draft.documentIdentityKey = docIdentity;
      }

      await draft.save();
      return res.json({ draft: { ...draft.toObject(), id: String(draft._id) } });
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/:id/confirm",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: confirmSchema }),
  async (req, res, next) => {
    try {
      const result = await confirmPurchaseDraft({
        draftId: req.params.id,
        idempotencyKey: req.validatedBody.idempotencyKey,
        forcePostHistorical: req.validatedBody.forcePostHistorical,
        actor: req.user,
      });
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
