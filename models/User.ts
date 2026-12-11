import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["student", "teacher", "admin"], default: "student", index: true },
  profilePhoto: { type: String, default: "", maxlength: 900000 },
  bio: { type: String, trim: true, maxlength: 500, default: "" },
  city: { type: String, trim: true, maxlength: 60, default: "" },
  state: { type: String, trim: true, maxlength: 60, default: "" },
  education: { type: String, trim: true, maxlength: 200, default: "" },
}, { timestamps: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const User: Model<any> = models.User || model("User", s);
