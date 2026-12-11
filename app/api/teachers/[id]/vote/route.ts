import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await me();
  if (!u) return NextResponse.json({ error: "Vote dene ke liye login karo." }, { status: 401 });
  const b = z.object({ value: z.union([z.literal(1), z.literal(-1), z.literal(0)]) }).safeParse(await req.json().catch(() => null));
  if (!isValidObjectId(id) || !b.success) return NextResponse.json({ error: "Galat request." }, { status: 400 });
  await db();
  if (!(await Teacher.exists({ _id: id }))) return NextResponse.json({ error: "Teacher nahi mila." }, { status: 404 });
  const value = b.data.value;
  const old = await Vote.findOne({ teacher: id, user: u.id });
  const oldV = old?.value ?? 0;
  if (oldV !== value) {
    if (value === 0) await Vote.deleteOne({ teacher: id, user: u.id });
    else await Vote.findOneAndUpdate({ teacher: id, user: u.id }, { value }, { upsert: true });
    const dUp = (value === 1 ? 1 : 0) - (oldV === 1 ? 1 : 0);
    const dDn = (value === -1 ? 1 : 0) - (oldV === -1 ? 1 : 0);
    await Teacher.updateOne({ _id: id }, { $inc: { up: dUp, down: dDn, score: dUp - dDn, total: dUp + dDn } });
  }
  const t = await Teacher.findById(id).lean();
  return NextResponse.json({ up: t.up, down: t.down, score: t.score, myVote: value });
}
