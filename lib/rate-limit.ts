import { createHash } from "node:crypto";
import { RateLimit } from "@/models/RateLimit";

export function clientAddress(headers: Headers | Record<string, unknown> | undefined) {
  const get = (name: string): string | undefined => {
    if (!headers) return undefined;
    const value = headers instanceof Headers ? headers.get(name) : headers[name];
    return typeof value === "string" ? value : undefined;
  };

  const netlifyAddress = get("x-nf-client-connection-ip")?.trim();
  const realAddress = get("x-real-ip")?.trim();
  const forwarded = get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return netlifyAddress || realAddress || forwarded?.[forwarded.length - 1] || "unknown";
}

export async function consumeRateLimit(scope: string, identity: string, limit: number, windowMs: number) {
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + windowMs);
  const key = createHash("sha256").update(scope + ":" + identity).digest("hex");
  const windowActive = { $gt: ["$expiresAt", now] };
  const pipeline = [{
    $set: {
      count: { $cond: [windowActive, { $add: [{ $ifNull: ["$count", 0] }, 1] }, 1] },
      windowStartedAt: { $cond: [windowActive, "$windowStartedAt", now] },
      expiresAt: { $cond: [windowActive, "$expiresAt", nextExpiry] },
    },
  }];

  let record;
  try {
    record = await RateLimit.findOneAndUpdate(
      { key },
      pipeline,
      { new: true, upsert: true, updatePipeline: true },
    ).lean();
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    record = await RateLimit.findOneAndUpdate(
      { key },
      pipeline,
      { new: true, upsert: false, updatePipeline: true },
    ).lean();
    if (!record) throw error;
  }

  if (!record) throw new Error("Could not update rate limit record");
  const expiry = new Date(record.expiresAt).getTime();
  return {
    allowed: record.count <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((expiry - Date.now()) / 1000)),
  };
}
