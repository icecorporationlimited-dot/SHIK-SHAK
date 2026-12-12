import { NextResponse } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { Report } from "@/models/Report";
import { Review } from "@/models/Review";
import { Teacher } from "@/models/Teacher";

const schema = z.object({
  status: z.enum(["under_review", "resolved", "rejected"]),
  action: z.enum(["none", "hide_content"]).optional().default("none"),
  adminNote: z.string().trim().max(500).optional().default(""),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await me();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Invalid report ID." }, { status: 400 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid moderation update." }, { status: 400 });
  await db();
  const report = await Report.findById(id);
  if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

  if (parsed.data.action === "hide_content") {
    if (report.targetType === "review") {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          await Review.updateOne({ _id: report.targetId, teacher: report.teacher }, { $set: { isHidden: true } }, { session });
          const [stats] = await Review.aggregate([
            { $match: { teacher: report.teacher, isHidden: { $ne: true } } },
            { $group: { _id: null, sum: { $sum: "$stars" }, count: { $sum: 1 }, five: { $sum: { $cond: [{ $eq: ["$stars", 5] }, 1, 0] } } } },
          ]).session(session);
          await Teacher.updateOne({ _id: report.teacher }, { $set: { ratingSum: stats?.sum ?? 0, ratingCount: stats?.count ?? 0, fiveStarCount: stats?.five ?? 0, avg: stats?.count ? stats.sum / stats.count : 0 } }, { session });
        });
      } finally {
        await session.endSession();
      }
    } else {
      await Teacher.updateOne({ _id: report.teacher }, { $set: { isHidden: true } });
    }
  }

  report.status = parsed.data.status;
  report.adminNote = parsed.data.adminNote;
  await report.save();
  return NextResponse.json({ ok: true, status: report.status });
}
