/* eslint-disable @typescript-eslint/no-explicit-any */
import { Schema, model, models, type Model } from "mongoose";
export const SUBJECTS = ["Physics","Organic Chemistry","Physical Chemistry","Inorganic Chemistry","Botany","Zoology","Maths"] as const;
export const EXAMS = ["JEE","NEET","JEE + NEET"] as const;
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  subject: { type: String, enum: SUBJECTS, required: true, index: true },
  institute: { type: String, required: true, trim: true, maxlength: 40 },
  exam: { type: String, enum: EXAMS, required: true },
  bio: { type: String, trim: true, maxlength: 200, default: "" },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  up: { type: Number, default: 0 }, down: { type: Number, default: 0 },
  score: { type: Number, default: 0, index: true }, total: { type: Number, default: 0 },
  ratingSum: { type: Number, default: 0 }, ratingCount: { type: Number, default: 0 },
  avg: { type: Number, default: 0 },
}, { timestamps: true });
s.index({ name: 1, subject: 1, institute: 1 });
export const Teacher: Model<any> = models.Teacher || model("Teacher", s);
