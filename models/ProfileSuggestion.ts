import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  teacher: { type: Schema.Types.ObjectId, ref: "Teacher", required: true, index: true },
  submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  changes: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["pending", "processing"], default: "pending", index: true },
}, { timestamps: true });
s.index({ status:  1, createdAt: 1 });
s.index({ submittedBy: 1, createdAt: -1 });
export const ProfileSuggestion: Model<any> = models.ProfileSuggestion || model("ProfileSuggestion", s);
