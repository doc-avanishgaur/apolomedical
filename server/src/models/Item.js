import mongoose from "mongoose";
import { normalizeSearchText } from "../utils/dates.js";

export const CATEGORIES = ["tablets", "liquids", "first-aid", "devices"];
export const PRICE_GROUPS = ["none", "branded", "generic"];
export const SCHEDULES = ["", "H", "H1"];

const itemSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 60,
    },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    nameHi: { type: String, default: "", trim: true, maxlength: 180 },
    normalizedName: { type: String, default: "", index: true },
    strength: { type: String, default: "", trim: true, maxlength: 80 },
    dosageForm: { type: String, default: "", trim: true, maxlength: 80 },
    manufacturer: { type: String, default: "", trim: true, maxlength: 140 },
    category: {
      type: String,
      enum: CATEGORIES,
      default: "tablets",
      index: true,
    },
    packSizeLabel: { type: String, default: "1 unit", trim: true, maxlength: 80 },
    packSizeLabelHi: { type: String, default: "", trim: true, maxlength: 80 },
    baseUnit: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      default: "unit",
      maxlength: 40,
    },
    packUnitLabel: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      default: "unit",
      maxlength: 40,
    },
    unitsPerPack: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },
    reorderLevel: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
    priceGroup: { type: String, enum: PRICE_GROUPS, default: "none" },
    mrpPaise: {
      type: Number,
      default: null,
      validate: {
        validator: (v) => v === null || (Number.isInteger(v) && v >= 0),
        message: "MRP must be an integer in paise.",
      },
    },
    manualPricePaise: {
      type: Number,
      default: null,
      validate: {
        validator: (v) => v === null || (Number.isInteger(v) && v >= 0),
        message: "Manual selling price must be an integer in paise.",
      },
    },
    manualPriceOverrideReason: { type: String, default: "", maxlength: 300 },
    // Pharmacist-reviewed prescription classification — NEVER inferred from OCR/name/price group.
    schedule: { type: String, enum: SCHEDULES, default: "" },
    nrx: { type: Boolean, default: false },
    rxVerified: { type: Boolean, default: false },
    rxVerifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    rxVerifiedAt: { type: Date, default: null },
    // Explicit reviewed setting for items without expiry (e.g. thermometer, bandages).
    expiryNotApplicable: { type: Boolean, default: false },
    expirySettingReviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    published: { type: Boolean, default: false, index: true },
    verified: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["active", "review", "archived"],
      default: "active",
      index: true,
    },
    cachedQtyBase: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

itemSchema.pre("save", function normalizeFields(next) {
  this.normalizedName = normalizeSearchText(
    `${this.code} ${this.name} ${this.nameHi} ${this.strength} ${this.dosageForm}`,
  );
  next();
});

export const Item = mongoose.models.Item || mongoose.model("Item", itemSchema);
