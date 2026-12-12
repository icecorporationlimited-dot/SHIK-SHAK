import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { Teacher } from "@/models/Teacher";
import { ProfileSuggestion } from "@/models/ProfileSuggestion";
import { profileSuggestionChanges } from "@/lib/profile-suggestion";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await me();
  if (!user) return NextResponse.json({ error: "Sign in to suggest a profile correction." }, { status: 401 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher ID." }, { status: 400 });
  const parsed = profileSuggestionChanges.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid suggestion. Check the field values and try again.", issues: parsed.error.issues.map(x => ({ path: x.path, message: x.message })) }, { status: 400 });
  await db();
  const teacher = await Teacher.findOne({ _id: id, isHidden: { $ne: true } }).select("_id");
  if (!teacher) return NextResponse.json({ error: "Teacher profile not found." }, { status: 404 });
  const rate = await consumeRateLimit("profile-suggestion", String(user.id), 5, 10 * 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Too many suggestions. Please try again later." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const pending = await ProfileSuggestion.countDocuments({ submittedBy: user.id, status: "pending" });
  if (pending >= 5) return NextResponse.json({ error: "You already have 5 suggestions awaiting review." }, { status: 429 });
  const suggestion = await ProfileSuggestion.create({ teacher: id, submittedBy: user.id, changes: parsed.data });
  return NextResponse.json({ ok: true, id: String(suggestion._id), message: "Suggestion sent to admins for review. The public profile has not changed." }, { status: 201 });
}
