import { Router } from "express";
import { z } from "zod";
import { OpeningImport } from "../models/OpeningImport.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { sheetUploadMiddleware } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { badRequest } from "../utils/errors.js";
import {
  commitOpeningRows,
  generateOpeningTemplate,
  inspectSpreadsheet,
  parseOpeningSheetRows,
} from "../services/importService.js";
import { postOpeningBalance } from "../services/stockService.js";

const router = Router();

const manualOpeningSchema = z.object({
  itemId: z.string().min(1),
  closingCountDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  batchNumber: z.string().max(80).optional().default(""),
  expiryMonth: z.number().int().min(1).max(12).nullable().optional(),
  expiryYear: z.number().int().min(2000).max(2100).nullable().optional(),
  expiryNotApplicable: z.boolean().optional().default(false),
  mrpPaise: z.number().int().min(0).nullable().optional(),
  sellingPricePaise: z.number().int().min(0).nullable().optional(),
  purchaseCostPaise: z.number().int().min(0).nullable().optional(),
  supplier: z.string().max(160).optional().default(""),
  quantity: z.number().int().min(0).nullable(),
  unitMode: z.enum(["pack", "base"]).default("pack"),
  reason: z.string().max(300).optional().default("Manual opening stock count"),
});

const commitSchema = z.object({
  closingCountDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceType: z.enum(["manual", "csv", "xlsx", "photo"]).default("xlsx"),
  filename: z.string().max(200).optional().default(""),
  fileHashSha256: z.string().nullable().optional(),
  sheetName: z.string().max(120).optional().default(""),
  columnMapping: z.record(z.any()).optional().default({}),
  rows: z
    .array(
      z.object({
        code: z.string().min(1).max(60),
        name: z.string().min(1).max(180),
        nameHi: z.string().max(180).optional().default(""),
        strength: z.string().max(80).optional().default(""),
        unitLabel: z.string().max(40).optional().default("pack"),
        unitsPerPack: z.number().int().min(1).default(1),
        openingQty: z.number().int().min(0).nullable(),
        batchNumber: z.string().max(80).optional().default(""),
        expiryMonth: z.number().int().min(1).max(12).nullable().optional(),
        expiryYear: z.number().int().min(2000).max(2100).nullable().optional(),
        mrpPaise: z.number().int().min(0).nullable().optional(),
        category: z.enum(["tablets", "liquids", "first-aid", "devices"]).default("tablets"),
        unitMode: z.enum(["pack", "base"]).default("pack"),
      }),
    )
    .min(1)
    .max(500),
});

router.get("/template", requireAuth, async (req, res, next) => {
  try {
    const format = req.query.format === "csv" ? "csv" : "xlsx";
    const file = await generateOpeningTemplate(format);
    res.setHeader("Content-Type", file.mime);
    res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
    return res.send(file.buffer);
  } catch (err) {
    return next(err);
  }
});

router.post(
  "/inspect",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  sheetUploadMiddleware,
  async (req, res, next) => {
    try {
      if (!req.file) return next(badRequest("Please upload a CSV or XLSX file."));
      const inspection = await inspectSpreadsheet(req.file.buffer, req.file.originalname);
      return res.json(inspection);
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/preview",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  sheetUploadMiddleware,
  async (req, res, next) => {
    try {
      if (!req.file) return next(badRequest("Please upload a CSV or XLSX file."));
      const sheetName = String(req.body.sheetName || "Stock");
      const headerRowIndex = Number(req.body.headerRowIndex) || 1;
      let columnMapping = {};
      try {
        columnMapping = req.body.columnMapping
          ? JSON.parse(req.body.columnMapping)
          : {};
      } catch {
        return next(badRequest("Invalid columnMapping JSON."));
      }

      const parsed = await parseOpeningSheetRows({
        buffer: req.file.buffer,
        originalFilename: req.file.originalname,
        sheetName,
        columnMapping,
        headerRowIndex,
      });

      return res.json({ sheetName, ...parsed });
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/commit",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: commitSchema }),
  async (req, res, next) => {
    try {
      const result = await commitOpeningRows({
        ...req.validatedBody,
        actor: req.user,
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/manual",
  requireAuth,
  requireCsrf,
  requireRole("owner", "staff", "pharmacist"),
  validate({ body: manualOpeningSchema }),
  async (req, res, next) => {
    try {
      const result = await postOpeningBalance({
        ...req.validatedBody,
        actor: req.user,
      });
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  },
);

router.get("/history", requireAuth, async (_req, res, next) => {
  try {
    const imports = await OpeningImport.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("createdBy", "name email")
      .lean();
    return res.json({ imports });
  } catch (err) {
    return next(err);
  }
});

export default router;
