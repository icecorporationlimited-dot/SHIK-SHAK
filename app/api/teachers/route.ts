import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { me } from "@/lib/session";
import { consumeRateLimit } from "@/lib/rate-limit";
import { Teacher, SUBJECTS, EXAMS } from "@/models/Teacher";
import { Vote } from "@/models/Vote";
const esc = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/{/g, "\\{").replace(/}/g, "\\}");
const esc = (s: string) => s.replace(/[.*+?^$()|[\\]\\\\]/g, "\\const esc = (s: string) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");").replace(/{/g, "\\{").replace(/}/g, "\\}");
const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
const SORTS: Record<string, Record<string, 1 | -1>> = {
  top: { score: -1, up: -1 }, votes: { total: -1, score: -1 },
  stars: { avg: -1, ratingCount: -1 }, new: { createdAt: -1 },
};

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const f: Record<string, unknown> = {};
  const subject = p.get("subject"), exam = p.get("exam"), inst = p.get("institute"), q = p.get("q")?.trim();
  if (subject && (SUBJECTS as readonly string[]).includes(subject)) f.subject = subject;
  if (exam && (EXAMS as readonly string[]).includes(exam)) f.exam = exam;
  if (inst) f.institute = new RegExp("^" + esc(inst.slice(0, 40)) + "$", "i");
  if (q) f.$or = [{ name: new RegExp(esc(q.slice(0, 60)), "i") }, { institute: new RegExp(esc(q.slice(0, 60)), "i") }];
  await db();
  const list = await Teacher.find(f).sort(SORTS[p.get("sort") ?? "top"] ?? SORTS.top).limit(60).lean();
  const u = await me();
  const mine = new Map<string, number>();
  if (u) (await Vote.find({ user: u.id, teacher: { $in: list.map((t) => t._id) } }).lean()).forEach((v) => mine.set(String(v.teacher), v.value));
  return NextResponse.json(list.map((t) => ({ ...t, _id: String(t._id), createdBy: undefined, myVote: mine.get(String(t._id)) ?? 0 })));
}

const schema = z.object({
  name: z.string().trim().min(2).max(60), subject: z.enum(SUBJECTS), exam: z.enum(EXAMS),
  institute: z.string().trim().min(2).max(40), bio: z.string().trim().max(200).optional().default(""),
});
export async function POST(req: Request) {
  const u = await me();
  if (!u) return NextResponse.json({ error: "Pehle login karo." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Form ki details sahi bharo." }, { status: 400 });

  await db();
  const rate = await consumeRateLimit("teacher-create", String(u.id), 5, 10 * 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Aapne bahut teachers add kiye hain. Thodi der baad try karo." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const data = parsed.data;
  const nameKey = JSON.stringify([normalize(data.name), data.subject, normalize(data.institute)]);
  const duplicate = await Teacher.findOne({
    name: new RegExp("^" + esc(data.name) + "$", "i"),
    subject: data.subject,
    institute: new RegExp("^" + esc(data.institute) + "$", "i"),
  });
  if (duplicate) {
    return NextResponse.json({ error: "Ye teacher pehle se registered hai.", id: String(duplicate._id) }, { status: 409 });
  }

  try {
    const teacher = await Teacher.create({ ...data, nameKey, createdBy: u.id });
    return NextResponse.json({ id: String(teacher._id) }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "Ye teacher pehle se registered hai." }, { status: 409 });
    }
    throw error;
  }
}
