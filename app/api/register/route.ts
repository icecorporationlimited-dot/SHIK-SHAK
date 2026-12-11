import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { clientAddress, consumeRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(40),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(72),
});

export async function POST(req: Request) {
  await db();
  const rate = await consumeRateLimit("register", clientAddress(req.headers), 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Bahut zyada koshish. Thodi der baad try karo." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Naam, sahi email aur kam se kam 8 character ka password do." }, { status: 400 });

  if (await User.exists({ email: p.data.email }))
    return NextResponse.json({ error: "Ye email pehle se registered hai." }, { status: 409 });
  try {
    await User.create({ name: p.data.name, email: p.data.email, passwordHash: await bcrypt.hash(p.data.password, 12) });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "Ye email pehle se registered hai." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
