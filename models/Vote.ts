/* eslint-disable @typescript-eslint/no-explicit-any */
import { Schema, model, models, type Model } from "mongoose";
const s = new Schema({
  teacher: { type: Schema.Types.ObjectId, ref: "Teacher", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  value: { type: Number, enum: [1, -1], required: true },
}, { timestamps: true });
s.index({ teacher: 1, user: 1 }, { unique: true });
export const Vote: Model<any> = models.Vote || model("Vote", s);
