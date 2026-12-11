import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid teacher ID" },
        { status: 400 }
      );
    }

    await db();

    const teacher = await Teacher.findById(id).select("-createdBy").lean();

    if (!teacher) {
      return NextResponse.json(
        { error: "Teacher not found" },
        { status: 404 }
      );
    }

    const user = await me();
    let myVote = 0;

    if (user) {
      const vote = await Vote.findOne({
        teacher: id,
        user: user.id,
      }).lean();

      myVote = vote?.value ?? 0;
    }

    return NextResponse.json({
      ...teacher,
      _id: String(teacher._id),
      myVote,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load teacher profile" },
      { status: 500 }
    );
  }
}

 
const detailsText = (max: number) => z.string().trim().max(max);
const detailsList = (maxItems: number, maxLength: number) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);
const advancedDetailsSchema = z.object({
  qualification: detailsText(300).optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  specializations: detailsList(10, 60).optional(),
  languages: detailsList(8, 40).optional(),
  classLevels: detailsList(8, 40).optional(),
  teachingMode: z.enum(["Online", "Offline", "Both"]).optional(),
  achievements: detailsText(600).optional(),
  city: detailsText(60).optional(),
  state: detailsText(60).optional(),
  batchInfo: detailsText(300).optional(),
  feeInfo: detailsText(120).optional(),
  demoUrl: z.union([z.literal(""), z.string().url().max(300).refine((value) => /^https?:\/\//i.test(value))]).optional(),
}).strict();

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });
  }
  const user = await me();
  if (!user) {
    return NextResponse.json({ error: "Login required." }, { status: 401 });
  }
  const parsed = advancedDetailsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check the profile details and try again." }, { status: 400 });
  }
  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "No profile changes were provided." }, { status: 400 });
  }

  await db();
  const rate = await consumeRateLimit("teacher-profile-edit", String(user.id), 10, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many profile updates. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const existing = await Teacher.findById(id).select("createdBy");
  if (!existing) return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
  const isOwner = String(existing.createdBy) === String(user.id);
  if (!isOwner && user.role !== "admin") {
    return NextResponse.json({ error: "Only the profile owner can edit these details." }, { status: 403 });
  }

  const updated = await Teacher.findByIdAndUpdate(
    id, { $set: parsed.data }, { new: true, runValidators: true }
  ).select("-createdBy").lean();

  return NextResponse.json({
    ok: true,
    details: {
      qualification: updated?.qualification ?? "",
      experienceYears: updated?.experienceYears ?? 0,
      specializations: updated?.specializations ?? [],
      languages: updated?.languages ?? [],
      classLevels: updated?.classLevels ?? [],
      teachingMode: updated?.teachingMode ?? "Both",
      achievements: updated?.achievements ?? "",
      city: updated?.city ?? "",
      state: updated?.state ?? "",
      batchInfo: updated?.batchInfo ?? "",
      feeInfo: updated?.feeInfo ?? "",
      demoUrl: updated?.demoUrl ?? "",
    },
  });
}
