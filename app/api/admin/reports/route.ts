import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Report } from "@/models/Report";

export async function GET() {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  await db();
  const reports = await Report.find({}).sort({ createdAt: -1 }).limit(200)
    .populate("reporter", "name email")
    .populate("teacher", "name subject institute")
    .lean();
  return NextResponse.json(reports.map(r => ({
    id: String(r._id), targetType: r.targetType, targetId: String(r.targetId),
    reason: r.reason, details: r.details, status: r.status, adminNote: r.adminNote,
    createdAt: r.createdAt, reporter: r.reporter, teacher: r.teacher,
  })));
}
