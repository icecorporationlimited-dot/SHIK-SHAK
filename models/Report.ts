import { Schema, model, models, type Model } from "mongoose";

const schema = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  targetType: { type: String, enum: ["teacher", "review"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  teacher: { type: Schema.Types.ObjectId, ref: "Teacher", required: true, index: true },
  reason: { type: String, enum: ["fake_profile", "incorrect_information", "fake_review", "inappropriate_content", "impersonation", "harassment", "other"], required: true },
  details: { type: String, trim: true, maxlength: 500, default: "" },
  status: { type: String, enum: ["pending", "under_review", "resolved", "rejected"], default: "pending", index: true },
  adminNote: { type: String, trim: true, maxlength: 500, default: "" },
}, { timestamps: true });

schema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });
export const Report: Model<any> = models.Report || model("Report", schema);
