import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 40 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["student", "teacher", "admin"], default: "student", index: true },
}, { timestamps: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const User: Model<any> = models.User || model("User", s);
