import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { TeacherSubmission } from "@/models/TeacherSubmission";
import { teacherSubmissionSchema } from "@/lib/teacher-submission";
export async function POST(req: Request) {
 const user = await me();
 if (!user) return NextResponse.json({ error: "Sign in to submit a teacher." }, { status: 401 });
 const parsed = teacherSubmissionSchema.safeParse(await req.json().catch(() => null));
 if (!parsed.success) return NextResponse.json({ error: "Please check all required fields and image format.", issues: parsed.error.issues.map(x => ({ path: x.path, message: x.message })) }, { status: 400 });
 await db();
 const rate = await consumeRateLimit("teacher-submission", String(user.id), 3, 60 * 60_000);
 if (!rate.allowed) return NextResponse.json({ error: "You can submit up to 3 teacher profiles per hour." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
 if (await TeacherSubmission.countDocuments({ submittedBy: user.id, status: "pending" }) >= 5) return NextResponse.json({ error: "You already have 5 submissions awaiting review." }, { status: 429 });
 const submission = await TeacherSubmission.create({ submittedBy: user.id, payload: parsed.data });
 return NextResponse.json({ ok: true, id: String(submission._id), message: "Teacher submitted for community review. It will be published only after approval." }, { status: 201 });
}
