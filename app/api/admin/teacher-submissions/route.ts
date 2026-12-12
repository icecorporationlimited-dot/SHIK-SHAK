import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { TeacherSubmission } from "@/models/TeacherSubmission";
import { Teacher } from "@/models/Teacher";
const normalize = (v: string) => v.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
export async function GET() {
 const user = await me();
 if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
 await db();
 const rows = await TeacherSubmission.find({ status: "pending" }).sort({ createdAt: 1 }).limit(100).populate("submittedBy", "name").lean();
 const items = await Promise.all(rows.map(async (row: any) => {
  const p = row.payload || {};
  const nameKey = JSON.stringify([normalize(p.name || ""), p.subject, normalize(p.institute || "")]);
  const duplicate = await Teacher.findOne({ nameKey }).select("_id name subject institute").lean();
  return { _id: String(row._id), payload: p, createdAt: row.createdAt, submittedBy: row.submittedBy?.name || "Former user",
   duplicate: duplicate ? { _id: String(duplicate._id), name: duplicate.name, subject: duplicate.subject, institute: duplicate.institute } : null };
 }));
 return NextResponse.json(items);
}
