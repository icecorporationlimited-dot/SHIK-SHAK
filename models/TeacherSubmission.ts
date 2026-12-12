import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  payload: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: ["pending", "processing"], default: "pending", index: true },
}, { timestamps: true });
s.index({ status: 1, createdAt: 1 });
s.index({ submittedBy: 1, createdAt: -1 });
export const TeacherSubmission: Model<any> = models.TeacherSubmission || model("TeacherSubmission", s);
