import mongoose from "mongoose";
import { expiryToEndDate } from "../utils/dates.js";

const batchSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    batchNumber: { type: String, default: null, uppercase: true, trim: true, maxlength: 80 },
    batchKey: { type: String, required: true, trim: true, maxlength: 100 },
    expiryMonth: { type: Number, default: null, min: 1, max: 12 },
    expiryYear: { type: Number, default: null, min: 2000, max: 2100 },
    expiryDate: { type: Date, default: null, index: true },
    expiryNotApplicable: { type: Boolean, default: false },
    mrpPaise: {
      type: Number,
      default: null,
      validate: (v) => v === null || (Number.isInteger(v) && v >= 0),
    },
    // Private supplier/cost fields — NEVER exposed in public catalogue API.
    purchaseCostPaise: {
      type: Number,
      default: null,
      validate: (v) => v === null || (Number.isInteger(v) && v >= 0),
    },
    supplierDiscountPercent: { type: Number, default: null, min: 0, max: 100 },
    tradeRatePaise: {
      type: Number,
      default: null,
      validate: (v) => v === null || (Number.isInteger(v) && v >= 0),
    },
    gstPercent: { type: Number, default: null, min: 0, max: 100 },
    supplier: { type: String, default: "", trim: true, maxlength: 160 },
    // Explicit batch-level manual customer selling price override (integer paise per pack).
    sellingPricePaise: {
      type: Number,
      default: null,
      validate: (v) => v === null || (Number.isInteger(v) && v >= 0),
    },
    manualPriceOverrideReason: { type: String, default: "", maxlength: 300 },
    qtyBase: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },
    openingCounted: { type: Boolean, default: false },
    openingCountDate: { type: String, default: null },
    status: {
      type: String,
      enum: ["active", "review", "quarantined", "expired"],
      default: "active",
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    verifiedAt: { type: Date, default: null },
    sourcePurchaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseDraft",
      default: null,
    },
    notes: { type: String, default: "", maxlength: 400 },
  },
  { timestamps: true },
);

batchSchema.index({ itemId: 1, batchKey: 1 }, { unique: true });

batchSchema.pre("save", function syncExpiry(next) {
  if (this.batchNumber) {
    this.batchKey = this.batchNumber.toUpperCase().trim();
  }
  if (this.expiryNotApplicable) {
    this.expiryMonth = null;
    this.expiryYear = null;
    this.expiryDate = null;
  } else if (this.expiryMonth && this.expiryYear) {
    this.expiryDate = expiryToEndDate(this.expiryMonth, this.expiryYear);
  }
  next();
});

export const Batch = mongoose.models.Batch || mongoose.model("Batch", batchSchema);
