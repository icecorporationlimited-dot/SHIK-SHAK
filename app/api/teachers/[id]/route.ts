import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { Teacher, SUBJECTS, EXAMS } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
import { Review } from "@/models/Review";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });
    await db();
    const teacher = await Teacher.findOne({ _id: id, isHidden: { $ne: true } }).select("-createdBy -verifiedBy").lean();
    if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    const user = await me();
    let myVote = 0;
    if (user) { const vote = await Vote.findOne({ teacher: id, user: user.id }).lean(); myVote = vote?.value ?? 0; }
    const fiveStarCount = await Review.countDocuments({ teacher: id, stars: 5, isHidden: { $ne: true } });
    return NextResponse.json({ ...teacher, _id: String(teacher._id), myVote, fiveStarCount, isGuru: fiveStarCount >= 20 });
  } catch { return NextResponse.json({ error: "Could not load teacher profile" }, { status: 500 }); }
}

const detailsText = (max: number) => z.string().trim().max(max);
const detailsList = (maxItems: number, maxLength: number) => z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);
const updateSchema = z.object({
  name: detailsText(60).min(2).optional(),
  subject: z.enum(SUBJECTS).optional(),
  exam: z.enum(EXAMS).optional(),
  institute: detailsText(80).min(2).optional(),
  bio: detailsText(500).optional(),
  qualification: detailsText(300).optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),
  specializations: detailsList(10, 60).optional(),
  languages: detailsList(8, 40).optional(),
  classLevels: detailsList(8, 40).optional(),
  teachingMode: z.enum(["Online", "Offline", "Both"]).optional(),
  achievements: detailsText(600).optional(),
  previousInstitutes: z.array(z.object({ name: detailsText(100).min(2), designation: detailsText(80).optional().default(""), subject: detailsText(80).optional().default(""), fromYear: z.number().int().min(1950).max(2100).optional(), toYear: z.number().int().min(1950).max(2100).optional(), currentlyWorking: z.boolean().optional().default(false) }).strict()).max(12).optional(),
  airProduced: z.array(z.object({ exam: detailsText(80).min(2), rank: z.number().int().min(1).max(1000000), year: z.number().int().min(1950).max(2100), studentName: detailsText(80).optional().default(""), note: detailsText(180).optional().default("") }).strict()).max(30).optional(),
  city: detailsText(60).optional(), state: detailsText(60).optional(),
  batchInfo: detailsText(300).optional(), feeInfo: detailsText(120).optional(),
  demoUrl: z.union([z.literal(""), z.string().url().max(300).refine((v) => /^https?:\/\//i.test(v))]).optional(),
}).strict();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher ID" }, { status: 400 });
  const user = await me();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Profile changes must be submitted through Suggest an Edit and approved by an admin." }, { status: 403 });
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return NextResponse.json({ error: "Check the profile details and try again." }, { status: 400 });
  await db();
  const rate = await consumeRateLimit("teacher-profile-edit", String(user.id), 10, 10 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Too many profile updates. Try again later." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const existing = await Teacher.findById(id).select("name subject institute");
  if (!existing) return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
  const next = { name: parsed.data.name ?? existing.name, subject: parsed.data.subject ?? existing.subject, institute: parsed.data.institute ?? existing.institute };
  const set = { ...parsed.data } as Record<string, unknown>;
  if (parsed.data.name !== undefined || parsed.data.subject !== undefined || parsed.data.institute !== undefined) {
    const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\\s+/g, " ").toLocaleLowerCase("en");
    set.nameKey = JSON.stringify([normalize(next.name), next.subject, normalize(next.institute)]);
  }
  const updated = await Teacher.findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true }).select("-createdBy -verifiedBy").lean();
  const { _id, ...details } = updated as any;
  return NextResponse.json({ ok: true, details });
}
