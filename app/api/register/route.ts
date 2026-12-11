import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { User } from "@/models/User";

const schema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});
const hits = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 600000) {
    if (h.n >= 5) return NextResponse.json({ error: "Bahut zyada koshish. 10 minute baad try karo." }, { status: 429 });
    h.n++;
  } else hits.set(ip, { n: 1, t: now });

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Naam, sahi email aur kam se kam 8 character ka password do." }, { status: 400 });

  await db();
  if (await User.exists({ email: p.data.email }))
    return NextResponse.json({ error: "Ye email pehle se registered hai." }, { status: 409 });
  await User.create({ name: p.data.name, email: p.data.email, passwordHash: await bcrypt.hash(p.data.password, 12) });
  return NextResponse.json({ ok: true }, { status: 201 });
}
