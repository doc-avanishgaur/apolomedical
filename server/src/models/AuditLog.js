import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorName: { type: String, default: "system" },
    actorRoles: { type: [String], default: [] },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true, index: true },
    entityId: { type: String, default: "" },
    summary: { type: String, required: true, maxlength: 500 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

function rejectAuditMutation(next) {
  next(new Error("AuditLog is append-only."));
}

auditLogSchema.pre("updateOne", rejectAuditMutation);
auditLogSchema.pre("updateMany", rejectAuditMutation);
auditLogSchema.pre("findOneAndUpdate", rejectAuditMutation);
auditLogSchema.pre("deleteOne", rejectAuditMutation);
auditLogSchema.pre("deleteMany", rejectAuditMutation);
auditLogSchema.pre("findOneAndDelete", rejectAuditMutation);

export const AuditLog =
  mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
