import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireCsrf } from "../middleware/csrf.js";
import { validate } from "../middleware/validate.js";
import { getOrCreateSettings } from "../services/settingsService.js";
import { recordAudit } from "../services/auditService.js";

const router = Router();

const bilingualSchema = z.object({
  en: z.string().max(300),
  hi: z.string().max(300),
});

const settingsPatchSchema = z.object({
  name: bilingualSchema.optional(),
  locality: bilingualSchema.optional(),
  address: bilingualSchema.optional(),
  state: z.string().max(120).optional(),
  phone: z
    .string()
    .regex(/^$|^\+?[0-9]{7,15}$/, "Use international format without spaces, e.g. +919876543210")
    .optional(),
  mapsUrl: z
    .string()
    .refine((v) => v === "" || v.startsWith("https://"), "Maps link must start with https://")
    .optional(),
  opening: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  closing: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  pharmacistName: bilingualSchema.optional(),
  registration: z.string().max(120).optional(),
  qualification: z.string().max(120).optional(),
  holder: bilingualSchema.optional(),
  constitution: bilingualSchema.optional(),
  form20: z.string().max(120).optional(),
  form21: z.string().max(120).optional(),
  issueDate: z.string().max(60).optional(),
  validUpto: z.string().max(60).optional(),
  fileNo: z.string().max(120).optional(),
  siteId: z.string().max(120).optional(),
  authority: bilingualSchema.optional(),
  openingClosingCountDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  exactPublicQuantity: z.boolean().optional(),
  demo: z.boolean().optional(),
  discounts: z
    .object({
      enabled: z.boolean(),
      brandedPercent: z.number().int().min(0).max(100),
      genericPercent: z.number().int().min(0).max(100),
      confirmApproval: z.boolean().optional(),
    })
    .optional(),
});

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  "/",
  requireAuth,
  requireCsrf,
  requireRole("owner"),
  validate({ body: settingsPatchSchema }),
  async (req, res, next) => {
    try {
      const settings = await getOrCreateSettings();
      const data = req.validatedBody;

      const { discounts, ...rest } = data;
      Object.assign(settings, rest);

      if (discounts) {
        settings.discounts.brandedPercent = discounts.brandedPercent;
        settings.discounts.genericPercent = discounts.genericPercent;
        if (discounts.enabled && !discounts.confirmApproval && !settings.discounts.enabled) {
          return res.status(400).json({
            error: {
              code: "DISCOUNT_CONFIRMATION_REQUIRED",
              message: "Owner must explicitly confirm customer MRP discounts before enabling them.",
            },
          });
        }
        settings.discounts.enabled = discounts.enabled;
        if (discounts.enabled && discounts.confirmApproval) {
          settings.discounts.confirmedBy = req.user._id;
          settings.discounts.confirmedAt = new Date();
        }
      }

      await settings.save();
      await recordAudit({
        actor: req.user,
        action: "settings.updated",
        entityType: "store_settings",
        entityId: settings._id,
        summary: `Updated store settings (discountsEnabled=${settings.discounts.enabled}, exactPublicQuantity=${settings.exactPublicQuantity})`,
      });

      return res.json({ settings });
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
