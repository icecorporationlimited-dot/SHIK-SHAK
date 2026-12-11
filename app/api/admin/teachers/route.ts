import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
export async function GET() {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  await db();
  const teachers = await Teacher.find({}).sort({ createdAt: -1 }).limit(200).select("-verifiedBy").lean();
  return NextResponse.json(teachers.map((t) => ({ ...t, _id: String(t._id), createdBy: String(t.createdBy) })));
}
