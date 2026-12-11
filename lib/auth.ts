/* eslint-disable @typescript-eslint/no-explicit-any */
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { User } from "@/models/User";
import { clientAddress, consumeRateLimit } from "@/lib/rate-limit";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Email",
      credentials: { email: {}, password: {} },
      async authorize(c, req) {
        if (!c?.email || !c?.password) return null;
        await db();
        const rate = await consumeRateLimit("login", clientAddress(req.headers), 20, 15 * 60 * 1000);
        if (!rate.allowed) return null;
        const u = await User.findOne({ email: c.email.toLowerCase().trim() });
        if (!u) return null;
        const ok = await bcrypt.compare(c.password, u.passwordHash);
        const role = u.email.toLowerCase() === "arnavsharmavi@gmail.com" ? "admin" : (u.role === "teacher" ? "teacher" : "student");
        return ok ? ({ id: String(u._id), name: u.name, email: u.email, role } as any) : null;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) { token.id = user.id; token.role = (user as any).role; }
      // Promote the configured owner account on every token refresh, including older sessions.
      if (String(token.email || "").toLowerCase() === "arnavsharmavi@gmail.com") token.role = "admin";
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = String(token.email || session.user.email || "").toLowerCase() === "arnavsharmavi@gmail.com" ? "admin" : token.role;
      }
      return session;
    },
  },
};
