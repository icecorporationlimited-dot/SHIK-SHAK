import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { Teacher } from "@/models/Teacher";
import { Review } from "@/models/Review";
import { Report } from "@/models/Report";

const schema = z.object({
  targetType: z.enum(["teacher", "review"]),
  targetId: z.string().regex(/^[a-f\d]{24}$/i),
  teacherId: z.string().regex(/^[a-f\d]{24}$/i),
  reason: z.enum(["fake_profile", "incorrect_information", "fake_review", "inappropriate_content", "impersonation", "harassment", "other"]),
  details: z.string().trim().max(500).optional().default(""),
});

export async function POST(req: Request) {
  const user = await me();
  if (!user) return NextResponse.json({ error: "Please sign in to submit a report." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the report details and try again." }, { status: 400 });
  const data = parsed.data;
  if (!isValidObjectId(data.targetId) || !isValidObjectId(data.teacherId)) return NextResponse.json({ error: "Invalid report target." }, { status: 400 });

  await db();
  const rate = await consumeRateLimit("content-report", String(user.id), 8, 60 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Report limit reached. Please try again later." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });

  const teacher = await Teacher.findOne({ _id: data.teacherId, isHidden: { $ne: true } }).select("_id");
  if (!teacher) return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
  if (data.targetType === "teacher" && data.targetId !== data.teacherId) return NextResponse.json({ error: "Invalid teacher report target." }, { status: 400 });
  if (data.targetType === "review") {
    const review = await Review.findOne({ _id: data.targetId, teacher: data.teacherId, isHidden: { $ne: true } }).select("_id");
    if (!review) return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  try {
    await Report.create({ reporter: user.id, targetType: data.targetType, targetId: data.targetId, teacher: data.teacherId, reason: data.reason, details: data.details });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "You have already reported this item." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
