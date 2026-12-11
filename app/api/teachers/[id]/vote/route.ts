import { NextResponse } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await me();
  if (!u) return NextResponse.json({ error: "Vote dene ke liye login karo." }, { status: 401 });

  const body = z.object({ value: z.union([z.literal(1), z.literal(-1), z.literal(0)]) })
    .safeParse(await req.json().catch(() => null));
  if (!isValidObjectId(id) || !body.success) {
    return NextResponse.json({ error: "Galat request." }, { status: 400 });
  }

  await db();
  const limit = await consumeRateLimit("vote", String(u.id), 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Bahut jaldi votes submit ho rahe hain. Thodi der baad try karo." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const session = await mongoose.startSession();
  let result: { up: number; down: number; score: number; myVote: number } | null = null;
  try {
    await session.withTransaction(async () => {
      const teacherExists = await Teacher.exists({ _id: id }).session(session);
      if (!teacherExists) throw new Error("TEACHER_NOT_FOUND");

      const previous = await Vote.findOne({ teacher: id, user: u.id }).session(session).lean();
      const oldValue = previous?.value ?? 0;
      const newValue = body.data.value;

      if (oldValue !== newValue) {
        if (newValue === 0) {
          await Vote.deleteOne({ teacher: id, user: u.id }).session(session);
        } else {
          await Vote.findOneAndUpdate(
            { teacher: id, user: u.id },
            { $set: { value: newValue } },
            { upsert: true, new: true, session, setDefaultsOnInsert: true }
          );
        }

        const upDelta = Number(newValue === 1) - Number(oldValue === 1);
        const downDelta = Number(newValue === -1) - Number(oldValue === -1);
        const updated = await Teacher.findByIdAndUpdate(
          id,
          { $inc: { up: upDelta, down: downDelta, score: upDelta - downDelta, total: upDelta + downDelta } },
          { new: true, session }
        ).lean();
        if (!updated) throw new Error("TEACHER_NOT_FOUND");
        result = { up: updated.up, down: updated.down, score: updated.score, myVote: newValue };
      } else {
        const current = await Teacher.findById(id).session(session).lean();
        if (!current) throw new Error("TEACHER_NOT_FOUND");
        result = { up: current.up, down: current.down, score: current.score, myVote: oldValue };
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "TEACHER_NOT_FOUND") {
      return NextResponse.json({ error: "Teacher nahi mila." }, { status: 404 });
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return NextResponse.json(result);
}
