import mongoose from "mongoose";
const uri = process.env.MONGODB_URI as string;
const g = globalThis as unknown as { _m?: { c: typeof mongoose | null; p: Promise<typeof mongoose> | null } };
const cache = (g._m ??= { c: null, p: null });
export async function db() {
  if (!uri) throw new Error("MONGODB_URI missing in .env.local");
  if (cache.c) return cache.c;
  cache.p ??= mongoose.connect(uri, { dbName: "shikshak" });
  cache.c = await cache.p;
  return cache.c;
}
