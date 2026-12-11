import { Schema, model, models, type Model } from "mongoose";

type RateLimitDocument = {
  key: string;
  count: number;
  windowStartedAt: Date;
  expiresAt: Date;
};

const schema = new Schema<RateLimitDocument>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  windowStartedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit: Model<RateLimitDocument> =
  models.RateLimit || model<RateLimitDocument>("RateLimit", schema);
