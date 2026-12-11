import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
const g = globalThis as unknown as {
  _m?: { c: typeof mongoose | null; p: Promise<typeof mongoose> | null };
};
const cache = (g._m ??= { c: null, p: null });

export async function db() {
  if (!uri) throw new Error("MONGODB_URI missing in environment");
  if (cache.c?.connection.readyState === 1) return cache.c;

  if (!cache.p) {
    cache.p = mongoose.connect(uri, { dbName: "shikshak" }).catch((error) => {
      cache.p = null;
      cache.c = null;
      throw error;
    });
  }

  try {
    cache.c = await cache.p;
    return cache.c;
  } catch (error) {
    cache.p = null;
    cache.c = null;
    throw error;
  }
}
