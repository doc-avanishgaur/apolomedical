import mongoose from "mongoose";

const newItemSpecSchema = new mongoose.Schema(
  {
    code: { type: String, default: "", trim: true, uppercase: true },
    name: { type: String, default: "", trim: true },
    nameHi: { type: String, default: "", trim: true },
    strength: { type: String, default: "", trim: true },
    dosageForm: { type: String, default: "", trim: true },
    category: {
      type: String,
      enum: ["tablets", "liquids", "first-aid", "devices"],
      default: "tablets",
    },
    baseUnit: { type: String, default: "unit", trim: true },
    packUnitLabel: { type: String, default: "pack", trim: true },
    unitsPerPack: { type: Number, default: 1, min: 1 },
    packSizeLabel: { type: String, default: "1 unit", trim: true },
    expiryNotApplicable: { type: Boolean, default: false },
  },
  { _id: false },
);

const purchaseLineSchema = new mongoose.Schema(
  {
    lineIndex: { type: Number, required: true },
    description: { type: String, required: true, trim: true, maxlength: 240 },
    matchedItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      default: null,
    },
    matchCandidates: {
      type: [
        {
          itemId: { type: mongoose.Schema.Types.ObjectId, ref: "Item" },
          code: String,
          name: String,
          packSizeLabel: String,
          score: Number,
          _id: false,
        },
      ],
      default: [],
    },
    matchConfirmed: { type: Boolean, default: false },
    createNewItem: { type: Boolean, default: false },
    newItemSpec: { type: newItemSpecSchema, default: () => ({}) },
    packSizeLabel: { type: String, default: "", trim: true },
    unitMode: { type: String, enum: ["pack", "base"], default: "pack" },
    quantity: { type: Number, default: null, min: 0 },
    unitsPerPack: { type: Number, default: 1, min: 1 },
    batchNumber: { type: String, default: "", trim: true, uppercase: true },
    expiryMonth: { type: Number, default: null, min: 1, max: 12 },
    expiryYear: { type: Number, default: null, min: 2000, max: 2100 },
    expiryRaw: { type: String, default: "", trim: true },
    expiryNotApplicable: { type: Boolean, default: false },
    mrpPaise: { type: Number, default: null, min: 0 },
    supplierDiscountPercent: { type: Number, default: null, min: 0, max: 100 },
    tradeRatePaise: { type: Number, default: null, min: 0 },
    gstPercent: { type: Number, default: null, min: 0, max: 100 },
    lineAmountPaise: { type: Number, default: null, min: 0 },
    flags: { type: [String], default: [] },
    allowReviewLot: { type: Boolean, default: false },
  },
  { _id: true },
);

const purchaseDraftSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["draft", "needs_review", "posted", "historical_recorded", "rejected"],
      default: "needs_review",
      index: true,
    },
    documentType: {
      type: String,
      enum: ["packing_list", "tax_invoice", "register_photo", "manual"],
      default: "packing_list",
    },
    supplier: { type: String, default: "", trim: true, maxlength: 180 },
    documentNumber: { type: String, default: "", trim: true, maxlength: 100 },
    documentDate: { type: String, default: null }, // YYYY-MM-DD
    isHistorical: { type: Boolean, default: false },
    fileHashSha256: {
      type: String,
      default: undefined,
    },
    documentIdentityKey: {
      type: String,
      default: undefined,
    },
    imageFilename: { type: String, default: null },
    imageMime: { type: String, default: null },
    imageWidth: { type: Number, default: null },
    imageHeight: { type: Number, default: null },
    ocrProvider: { type: String, default: null },
    ocrRawText: { type: String, default: "", select: false },
    ocrConfidence: { type: Number, default: null },
    ocrFailed: { type: Boolean, default: false },
    ocrError: { type: String, default: "" },
    printedTotals: {
      lineCount: { type: Number, default: null },
      totalQty: { type: Number, default: null },
      totalAmountPaise: { type: Number, default: null },
    },
    lines: { type: [purchaseLineSchema], default: [] },
    discrepancies: { type: [String], default: [] },
    reviewNotes: { type: String, default: "", maxlength: 1000 },
    idempotencyKey: {
      type: String,
      default: undefined,
    },
    postedAt: { type: Date, default: null },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

purchaseDraftSchema.index(
  { fileHashSha256: 1 },
  { unique: true, partialFilterExpression: { fileHashSha256: { $type: "string" } } },
);
purchaseDraftSchema.index(
  { documentIdentityKey: 1 },
  { unique: true, partialFilterExpression: { documentIdentityKey: { $type: "string" } } },
);
purchaseDraftSchema.index(
  { idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } },
);

export const PurchaseDraft =
  mongoose.models.PurchaseDraft ||
  mongoose.model("PurchaseDraft", purchaseDraftSchema);
