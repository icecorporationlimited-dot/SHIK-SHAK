import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
import { ProfileSuggestion } from "@/models/ProfileSuggestion";
import { profileSuggestionChanges } from "@/lib/profile-suggestion";
export async function GET() {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  await db();
  const rows = await ProfileSuggestion.find({ status: "pending" }).sort({ createdAt: 1 }).limit(100)
    .populate("teacher", "name subject institute exam")
    .populate("submittedBy", "name")
    .lean();
  return NextResponse.json(rows.map((s: any) => ({
    _id: String(s._id), changes: s.changes, createdAt: s.createdAt,
    teacher: s.teacher ? { _id: String(s.teacher._id), name: s.teacher.name, subject: s.teacher.subject, institute: s.teacher.institute, exam: s.teacher.exam } : null,
    submittedBy: s.submittedBy ? { name: s.submittedBy.name } : { name: "Former user" },
  })));
}
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid suggestion ID." }, { status: 400 });
  const body = z.object({ action: z.enum(["approve", "reject"]) }).strict().safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Choose approve or reject." }, { status: 400 });
  await db();
  if (body.data.action === "reject") {
    const deleted = await ProfileSuggestion.findOneAndDelete({ _id: id, status: "pending" }).select("_id");
    if (!deleted) return NextResponse.json({ error: "Suggestion is no longer pending." }, { status: 409 });
    return NextResponse.json({ ok: true, action: "rejected", message: "Rejected suggestion permanently deleted." });
  }
  const suggestion = await ProfileSuggestion.findOneAndUpdate(
    { _id: id, status: "pending" }, { $set: { status: "processing" } }, { new: true },
  );
  if (!suggestion) return NextResponse.json({ error: "Suggestion is no longer pending." }, { status: 409 });
  try {
    const parsed = profileSuggestionChanges.safeParse(suggestion.changes);
    if (!parsed.success) throw new Error("Stored suggestion failed validation.");
    const teacher = await Teacher.findOneAndUpdate(
      { _id: suggestion.teacher, isHidden: { $ne: true } },
      { $set: parsed.data }, { new: true, runValidators: true },
    ).select("_id");
    if (!teacher) throw new Error("Teacher profile no longer exists or is hidden.");
    await ProfileSuggestion.deleteOne({ _id: suggestion._id, status: "processing" });
    return NextResponse.json({ ok: true, action: "approved", message: "Profile updated and suggestion removed." });
  } catch (error) {
    await ProfileSuggestion.updateOne({ _id: suggestion._id, status: "processing" }, { $set: { status: "pending" } });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not apply suggestion." }, { status: 400 });
  }
}
