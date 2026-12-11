import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Teacher } from "@/models/Teacher";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid teacher ID." }, { status: 400 });
  const body = z.object({ verified: z.boolean() }).strict().safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid verification update." }, { status: 400 });
  await db();
  const teacher = await Teacher.findByIdAndUpdate(id, {
    $set: { verified: body.data.verified, verifiedAt: body.data.verified ? new Date() : null, verifiedBy: body.data.verified ? user.id : null },
  }, { new: true, runValidators: true }).select("_id verified verifiedAt").lean();
  if (!teacher) return NextResponse.json({ error: "Teacher not found." }, { status: 404 });
  return NextResponse.json({ ok: true, teacher: { _id: String(teacher._id), verified: teacher.verified, verifiedAt: teacher.verifiedAt } });
}
