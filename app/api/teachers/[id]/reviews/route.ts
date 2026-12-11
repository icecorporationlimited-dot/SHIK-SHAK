import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
import { Review } from "@/models/Review";

type Ctx = { params: Promise<{ id: string }> };
async function refresh(id: string) {
  const [a] = await Review.aggregate([
    { $match: { teacher: new (await import("mongoose")).Types.ObjectId(id) } },
    { $group: { _id: null, sum: { $sum: "$stars" }, n: { $sum: 1 } } },
  ]);
  const sum = a?.sum ?? 0, n = a?.n ?? 0;
  await Teacher.updateOne({ _id: id }, { ratingSum: sum, ratingCount: n, avg: n ? sum / n : 0 });
}

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json([], { status: 400 });
  await db();
  const r = await Review.find({ teacher: id }).sort({ createdAt: -1 }).limit(50).lean();
  const u = await me();
  return NextResponse.json(r.map((x) => ({ id: String(x._id), name: x.userName, stars: x.stars, text: x.text, createdAt: x.createdAt, mine: u?.id === String(x.user) })));
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  const u = await me();
  if (!u) return NextResponse.json({ error: "Review ke liye login karo." }, { status: 401 });
  const b = z.object({ stars: z.number().int().min(1).max(5), text: z.string().trim().min(5).max(500) }).safeParse(await req.json().catch(() => null));
  if (!isValidObjectId(id) || !b.success) return NextResponse.json({ error: "Star aur kam se kam 5 akshar ka review do." }, { status: 400 });
  await db();
  if (!(await Teacher.exists({ _id: id }))) return NextResponse.json({ error: "Teacher nahi mila." }, { status: 404 });
  await Review.findOneAndUpdate({ teacher: id, user: u.id }, { ...b.data, userName: u.name }, { upsert: true });
  await refresh(id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const u = await me();
  if (!u || !isValidObjectId(id)) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  await db();
  await Review.deleteOne({ teacher: id, user: u.id });
  await refresh(id);
  return NextResponse.json({ ok: true });
}
