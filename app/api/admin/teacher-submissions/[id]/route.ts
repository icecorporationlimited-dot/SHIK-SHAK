import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
import { TeacherSubmission } from "@/models/TeacherSubmission";
import { teacherSubmissionSchema } from "@/lib/teacher-submission";
const normalize = (v: string) => v.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
 const user = await me();
 if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
 const { id } = await params;
 if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid submission ID." }, { status: 400 });
 const body = z.object({ action: z.enum(["approve", "reject"]) }).strict().safeParse(await req.json().catch(() => null));
 if (!body.success) return NextResponse.json({ error: "Choose approve or reject." }, { status: 400 });
 await db();
 const submission = await TeacherSubmission.findOneAndUpdate({ _id: id, status: "pending" }, { $set: { status: "processing" } }, { new: true });
 if (!submission) return NextResponse.json({ error: "Submission is no longer pending." }, { status: 409 });
 if (body.data.action === "reject") {
  await TeacherSubmission.deleteOne({ _id: id, status: "processing" });
  return NextResponse.json({ ok: true, action: "rejected" });
 }
 try {
  const parsed = teacherSubmissionSchema.safeParse(submission.payload);
  if (!parsed.success) throw new Error("Submission data failed validation.");
  const data = parsed.data;
  const nameKey = JSON.stringify([normalize(data.name), data.subject, normalize(data.institute)]);
  const duplicate = await Teacher.findOne({ nameKey }).select("_id");
  if (duplicate) throw new Error("A matching teacher profile already exists. Reject this duplicate and ask the contributor to suggest edits on the existing profile.");
  const teacher = await Teacher.create({ ...data, nameKey, createdBy: submission.submittedBy, verified: false, verifiedAt: null, verifiedBy: null });
  await TeacherSubmission.deleteOne({ _id: id, status: "processing" });
  return NextResponse.json({ ok: true, action: "approved", teacherId: String(teacher._id) });
 } catch (error) {
  await TeacherSubmission.updateOne({ _id: id, status: "processing" }, { $set: { status: "pending" } });
  return NextResponse.json({ error: error instanceof Error ? error.message : "Could not publish teacher." }, { status: 400 });
 }
}
