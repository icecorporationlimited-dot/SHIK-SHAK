import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { ProfileSuggestion } from "@/models/ProfileSuggestion";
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
