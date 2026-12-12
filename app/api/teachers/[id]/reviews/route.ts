import { NextResponse } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { Teacher } from "@/models/Teacher";
import { Review } from "@/models/Review";

type Ctx = { params: Promise<{ id: string }> };

async function refresh(id: string, session: mongoose.ClientSession) {
  const [aggregate] = await Review.aggregate([
    { $match: { teacher: new mongoose.Types.ObjectId(id), isHidden: { $ne: true } } },
    { $group: { _id: null, sum: { $sum: "$stars" }, n: { $sum: 1 }, five: { $sum: { $cond: [{ $eq: ["$stars", 5] }, 1, 0] } } } },
  ]).session(session);
  const sum = aggregate?.sum ?? 0;
  const count = aggregate?.n ?? 0;
  await Teacher.updateOne(
    { _id: id },
    { $set: { ratingSum: sum, ratingCount: count, fiveStarCount: aggregate?.five ?? 0, avg: count ? sum / count : 0 } },
    { session }
  );
}

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher id." }, { status: 400 });
  await db();
  const reviews = await Review.find({ teacher: id, isHidden: { $ne: true } }).sort({ createdAt: -1 }).limit(50).lean();
  const user = await me();
  return NextResponse.json(reviews.map((review) => ({
    id: String(review._id), name: review.userName, stars: review.stars,
    text: review.text, createdAt: review.createdAt, mine: user?.id === String(review.user),
  })));
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await me();
  if (!user) return NextResponse.json({ error: "Review ke liye login karo." }, { status: 401 });
  const parsed = z.object({
    stars: z.number().int().min(1).max(5),
    text: z.string().trim().min(5).max(500),
  }).safeParse(await req.json().catch(() => null));
  if (!isValidObjectId(id) || !parsed.success) return NextResponse.json({ error: "Star aur kam se kam 5 akshar ka review do." }, { status: 400 });

  await db();
  const rate = await consumeRateLimit("review-write", String(user.id), 10, 10 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Bahut saare reviews submit hue hain. Thodi der baad try karo." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const exists = await Teacher.exists({ _id: id, isHidden: { $ne: true } }).session(session);
      if (!exists) throw new Error("TEACHER_NOT_FOUND");
      await Review.findOneAndUpdate(
        { teacher: id, user: user.id },
        { $set: { ...parsed.data, userName: user.name, isHidden: false } },
        { upsert: true, new: true, session, setDefaultsOnInsert: true }
      );
      await refresh(id, session);
    });
  } catch (error) {
    if (error instanceof Error && error.message === "TEACHER_NOT_FOUND") return NextResponse.json({ error: "Teacher nahi mila." }, { status: 404 });
    throw error;
  } finally {
    await session.endSession();
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await me();
  if (!user) return NextResponse.json({ error: "Review delete karne ke liye login karo." }, { status: 401 });
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher id." }, { status: 400 });
  await db();
  const rate = await consumeRateLimit("review-delete", String(user.id), 10, 10 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Bahut saare requests. Thodi der baad try karo." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Review.deleteOne({ teacher: id, user: user.id }).session(session);
      await refresh(id, session);
    });
  } finally {
    await session.endSession();
  }
  return NextResponse.json({ ok: true });
}
