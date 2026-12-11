import { Schema, model, models, type Model } from "mongoose";

export const SUBJECTS = ["Physics","Organic Chemistry","Physical Chemistry","Inorganic Chemistry","Botany","Zoology","Maths"] as const;
export const EXAMS = ["JEE","NEET","JEE + NEET"] as const;

const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  subject: { type: String, enum: SUBJECTS, required: true, index: true },
  institute: { type: String, required: true, trim: true, maxlength: 40 },
  exam: { type: String, enum: EXAMS, required: true },
  bio: { type: String, trim: true, maxlength: 200, default: "" },
  profilePhotoUrl: { type: String, trim: true, maxlength: 500, default: "" },
  coverPhotoUrl: { type: String, trim: true, maxlength: 500, default: "" },
  gallery: { type: [{ url: { type: String, required: true }, caption: { type: String, maxlength: 120, default: "" } }], default: [] },
  qualifications: { type: [{ title: { type: String, required: true, maxlength: 100 }, institution: { type: String, maxlength: 120, default: "" }, year: { type: String, maxlength: 20, default: "" } }], default: [] },
  experienceYears: { type: Number, min: 0, max: 60, default: 0 },
  experienceSummary: { type: String, trim: true, maxlength: 1000, default: "" },
  batches: { type: [{ name: { type: String, required: true, maxlength: 100 }, exam: { type: String, maxlength: 40, default: "" }, mode: { type: String, enum: ["Online","Offline","Hybrid"], default: "Online" }, language: { type: String, maxlength: 60, default: "" }, description: { type: String, maxlength: 300, default: "" }, active: { type: Boolean, default: true } }], default: [] },
  languages: { type: [String], default: [] },
  achievements: { type: [String], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  up: { type: Number, default: 0 }, down: { type: Number, default: 0 },
  score: { type: Number, default: 0, index: true }, total: { type: Number, default: 0 },
  ratingSum: { type: Number, default: 0 }, ratingCount: { type: Number, default: 0 },
  avg: { type: Number, default: 0 },
}, { timestamps: true });

s.index({ name: 1, subject: 1, institute: 1 });
export const Teacher: Model<any> = models.Teacher || model("Teacher", s);
