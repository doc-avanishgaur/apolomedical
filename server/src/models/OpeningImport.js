import mongoose from "mongoose";

const openingImportSchema = new mongoose.Schema(
  {
    closingCountDate: { type: String, required: true }, // YYYY-MM-DD
    sourceType: {
      type: String,
      enum: ["manual", "csv", "xlsx", "photo"],
      required: true,
    },
    filename: { type: String, default: "" },
    fileHashSha256: { type: String, default: null, index: true },
    sheetName: { type: String, default: "" },
    columnMapping: { type: mongoose.Schema.Types.Mixed, default: {} },
    totalRows: { type: Number, default: 0 },
    importedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    errors: { type: [mongoose.Schema.Types.Mixed], default: [] },
    unresolvedRows: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: {
      type: String,
      enum: ["preview", "committed", "partial_with_unresolved", "failed"],
      default: "committed",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    committedAt: { type: Date, default: null },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);

export const OpeningImport =
  mongoose.models.OpeningImport ||
  mongoose.model("OpeningImport", openingImportSchema);
