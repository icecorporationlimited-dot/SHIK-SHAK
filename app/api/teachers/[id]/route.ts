import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { Teacher } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { me } from "@/lib/session";

const httpsUrl = z.string().trim().max(500).refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Use a valid secure https:// image or website URL.");

const profileSchema = z.object({
  bio: z.string().trim().max(200),
  profilePhotoUrl: httpsUrl,
  coverPhotoUrl: httpsUrl,
  gallery: z.array(z.object({
    url: httpsUrl.refine((value) => value.length > 0, "Photo URL is required."),
    caption: z.string().trim().max(120).default(""),
  })).max(8),
  qualifications: z.array(z.object({
    title: z.string().trim().min(2).max(100),
    institution: z.string().trim().max(120).default(""),
    year: z.string().trim().max(20).default(""),
  })).max(10),
  experienceYears: z.number().int().min(0).max(60),
  experienceSummary: z.string().trim().max(1000),
  batches: z.array(z.object({
    name: z.string().trim().min(2).max(100),
    exam: z.string().trim().max(40).default(""),
    mode: z.enum(["Online", "Offline", "Hybrid"]),
    language: z.string().trim().max(60).default(""),
    description: z.string().trim().max(300).default(""),
    active: z.boolean().default(true),
  })).max(20),
  languages: z.array(z.string().trim().min(2).max(40)).max(10),
  achievements: z.array(z.string().trim().min(2).max(180)).max(15),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(
  _: Request,
  { params }: Ctx
) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });
    }

    await db();
    const teacher = await Teacher.findById(id).lean();
    if (!teacher) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const user = await me();
    const myVote = user
      ? (await Vote.findOne({ teacher: id, user: user.id }).lean())?.value ?? 0
      : 0;

    const canEdit = Boolean(user && (
      user.role === "admin" || String(teacher.createdBy) === user.id
    ));
    const { createdBy: _createdBy, ...publicTeacher } = teacher;

    return NextResponse.json({
      ...publicTeacher,
      _id: String(teacher._id),
      myVote,
      canEdit,
    });
  } catch {
    return NextResponse.json({ error: "Could not load teacher profile" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });
  }

  const user = await me();
  if (!user) {
    return NextResponse.json({ error: "Please log in to edit this profile." }, { status: 401 });
  }

  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check profile fields and URL formats." }, { status: 400 });
  }

  await db();
  const teacher = await Teacher.findById(id).select("createdBy");
  if (!teacher) {
    return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  }
  if (user.role !== "admin" && String(teacher.createdBy) !== user.id) {
    return NextResponse.json({ error: "Only the profile creator or an admin can edit this profile." }, { status: 403 });
  }

  await Teacher.updateOne({ _id: id }, { $set: parsed.data });
  return NextResponse.json({ ok: true });
}
