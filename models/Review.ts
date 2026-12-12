/* eslint-disable @typescript-eslint/no-explicit-any */
import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  teacher: { type: Schema.Types.ObjectId, ref: "Teacher", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  userName: { type: String, required: true },
  stars: { type: Number, min: 1, max: 5, required: true },
  text: { type: String, required: true, trim: true, minlength: 5, maxlength: 500 },
  isHidden: { type: Boolean, default: false, index: true },
}, { timestamps: true });
s.index({ teacher: 1, user: 1 }, { unique: true });
export const Review: Model<any> = models.Review || model("Review", s);
