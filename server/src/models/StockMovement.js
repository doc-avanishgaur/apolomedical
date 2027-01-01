import mongoose from "mongoose";

export const MOVEMENT_TYPES = [
  "opening",
  "purchase",
  "sale",
  "sale_daily_total",
  "return_in",
  "damage",
  "expiry_removal",
  "adjustment_in",
  "adjustment_out",
  "reversal",
];

const stockMovementSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
      index: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
      index: true,
    },
    type: { type: String, enum: MOVEMENT_TYPES, required: true, index: true },
    qtyDeltaBase: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v !== 0,
        message: "qtyDeltaBase must be a non-zero integer.",
      },
    },
    balanceAfterBatchBase: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    balanceAfterItemBase: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isInteger,
    },
    unitLabel: { type: String, required: true, trim: true },
    unitQty: { type: Number, required: true, min: 1, validate: Number.isInteger },
    unitsPerUnit: { type: Number, required: true, min: 1, validate: Number.isInteger },
    unitPricePaise: { type: Number, default: null },
    sellingTotalPaise: { type: Number, default: null },
    mrpPaise: { type: Number, default: null },
    businessDate: { type: String, required: true, index: true },
    referenceType: { type: String, required: true, trim: true },
    referenceId: { type: String, required: true, trim: true, index: true },
    reversesMovementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StockMovement",
      default: undefined,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorName: { type: String, required: true, trim: true },
    reason: { type: String, default: "", trim: true, maxlength: 400 },
    idempotencyKey: {
      type: String,
      default: undefined,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

stockMovementSchema.index(
  { reversesMovementId: 1 },
  {
    unique: true,
    partialFilterExpression: { reversesMovementId: { $type: "objectId" } },
  },
);
stockMovementSchema.index(
  { idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  },
);

function rejectMutation(next) {
  next(new Error("StockMovement ledger is append-only. Use a linked reversal movement."));
}

stockMovementSchema.pre("updateOne", rejectMutation);
stockMovementSchema.pre("updateMany", rejectMutation);
stockMovementSchema.pre("findOneAndUpdate", rejectMutation);
stockMovementSchema.pre("deleteOne", rejectMutation);
stockMovementSchema.pre("deleteMany", rejectMutation);
stockMovementSchema.pre("findOneAndDelete", rejectMutation);

export const StockMovement =
  mongoose.models.StockMovement ||
  mongoose.model("StockMovement", stockMovementSchema);
