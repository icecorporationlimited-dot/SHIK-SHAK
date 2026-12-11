import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { Teacher, SUBJECTS, EXAMS } from "@/models/Teacher";
import { clientAddress, consumeRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
  role: z.enum(["student", "teacher"]).default("student"),
  subject: z.enum(SUBJECTS).optional(),
  exam: z.enum(EXAMS).optional(),
  institute: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional().default(""),
});

export async function POST(req: Request) {
  await db();
  const rate = await consumeRateLimit("register", clientAddress(req.headers), 5, 10 * 60 * 1000);
  if (!rate.allowed) return NextResponse.json({ error: "Bahut zyada koshish. Thodi der baad try karo." }, { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Registration details check karo. Teacher account ke liye subject, exam aur institute zaroori hain." }, { status: 400 });
  const data = p.data;
  const isAdminEmail = data.email === "arnavsharmavi@gmail.com";
  if (data.role === "teacher" && (!data.subject || !data.exam || !data.institute)) {
    return NextResponse.json({ error: "Teacher profile ke liye subject, exam aur institute required hain." }, { status: 400 });
  }
  if (await User.exists({ email: data.email })) return NextResponse.json({ error: "Ye email pehle se registered hai." }, { status: 409 });
  let createdUser: any;
  try {
    createdUser = await User.create({
      name: data.name, email: data.email,
      passwordHash: await bcrypt.hash(data.password, 12),
      role: isAdminEmail ? "admin" : data.role,
    });
    if (data.role === "teacher" && !isAdminEmail) {
      const nameKey = JSON.stringify([data.name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase(), data.subject, data.institute!.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase()]);
      await Teacher.create({
        name: data.name, subject: data.subject, exam: data.exam, institute: data.institute,
        bio: data.bio, nameKey, createdBy: createdUser._id, verified: false,
      });
    }
  } catch (error) {
    if (createdUser?._id) await User.deleteOne({ _id: createdUser._id });
    if ((error as { code?: number }).code === 11000) return NextResponse.json({ error: "Ye email ya teacher profile pehle se registered hai." }, { status: 409 });
    throw error;
  }
  return NextResponse.json({ ok: true, role: isAdminEmail ? "admin" : data.role }, { status: 201 });
}
