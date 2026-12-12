/* eslint-disable @typescript-eslint/no-explicit-any */
import { Schema, model, models, type Model } from "mongoose";
export const SUBJECTS = ["Physics","Organic Chemistry","Physical Chemistry","Inorganic Chemistry","Botany","Zoology","Maths"] as const;
export const EXAMS = ["JEE","NEET","JEE + NEET"] as const;
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  nameKey: { type: String, required: true, select: false },
  subject: { type: String, enum: SUBJECTS, required: true, index: true },
  institute: { type: String, required: true, trim: true, maxlength: 80 },
  exam: { type: String, enum: EXAMS, required: true },
  bio: { type: String, trim: true, maxlength: 500, default: "" },
  photoUrl: { type: String, default: "", maxlength: 900000 },
  qualification: { type: String, trim: true, maxlength: 300, default: "" },
  experienceYears: { type: Number, min: 0, max: 60, default: 0 },
  specializations: { type: [String], default: [] },
  languages: { type: [String], default: [] },
  classLevels: { type: [String], default: [] },
  teachingMode: { type: String, enum: ["Online", "Offline", "Both"], default: "Both" },
  achievements: { type: String, trim: true, maxlength: 600, default: "" },
  city: { type: String, trim: true, maxlength: 60, default: "" },
  state: { type: String, trim: true, maxlength: 60, default: "" },
  batchInfo: { type: String, trim: true, maxlength: 300, default: "" },
  feeInfo: { type: String, trim: true, maxlength: 120, default: "" },
  demoUrl: { type: String, trim: true, maxlength: 300, default: "" },
  verified: { type: Boolean, default: false, index: true },
  verifiedAt: { type: Date, default: null },
  verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  isHidden: { type: Boolean, default: false, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  up: { type: Number, default: 0 }, down: { type: Number, default: 0 },
  score: { type: Number, default: 0, index: true }, total: { type: Number, default: 0 },
  ratingSum: { type: Number, default: 0 }, ratingCount: { type: Number, default: 0 },
  fiveStarCount: { type: Number, default: 0 }, avg: { type: Number, default: 0 },
}, { timestamps: true });
s.index({ nameKey: 1 }, { unique: true, sparse: true });
export const Teacher: Model<any> = models.Teacher || model("Teacher", s);
