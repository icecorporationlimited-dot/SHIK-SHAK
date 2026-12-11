import { createHash } from "node:crypto";
import { RateLimit } from "@/models/RateLimit";

export function clientAddress(headers: Headers | Record<string, unknown> | undefined) {
  const get = (name: string): string | undefined => {
    if (!headers) return undefined;
    const value = headers instanceof Headers ? headers.get(name) : headers[name];
    return typeof value === "string" ? value : undefined;
  };

  // Most reverse proxies append the connecting client address as the final
  // X-Forwarded-For entry. Configure the hosting proxy to overwrite this header.
  const forwarded = get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return get("x-real-ip")?.trim() || forwarded?.[forwarded.length - 1] || "unknown";
}

export async function consumeRateLimit(
  scope: string,
  identity: string,
  limit: number,
  windowMs: number
) {
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + windowMs);
  const key = createHash("sha256").update(`${scope}:${identity}`).digest("hex");
  const windowActive = { $gt: ["$expiresAt", now] };
  const pipeline = [
    {
      $set: {
        count: {
          $cond: [windowActive, { $add: [{ $ifNull: ["$count", 0] }, 1] }, 1],
        },
        windowStartedAt: {
          $cond: [windowActive, "$windowStartedAt", now],
        },
        expiresAt: {
          $cond: [windowActive, "$expiresAt", nextExpiry],
        },
      },
    },
  ];

  let record;
  try {
    record = await RateLimit.findOneAndUpdate(
      { key },
      pipeline,
      { new: true, upsert: true }
    ).lean();
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    record = await RateLimit.findOneAndUpdate(
      { key },
      pipeline,
      { new: true, upsert: false }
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
