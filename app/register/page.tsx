"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function Register() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const r = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(data.error || "Sign up failed.");
        return;
      }

      const login = await signIn("credentials", { email: f.email, password: f.password, redirect: false });
      if (login?.error) {
        setErr("Account created. Please log in with your new credentials.");
        router.push("/login");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErr("Unable to create your account right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth panel">
      <h2>Create a new account</h2>
      <form onSubmit={submit}>
        <div><label htmlFor="n">Name</label><input id="n" name="name" required minLength={2} maxLength={40} autoComplete="name" /></div>
        <div><label htmlFor="e">Email</label><input id="e" name="email" type="email" required autoComplete="email" /></div>
        <div><label htmlFor="p">Password (at least 8 characters)</label><input id="p" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></div>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? "Please wait..." : "Create account"}</button>
      </form>
      <p className="note">Already have an account? <Link href="/login" className="link">Login</Link></p>
    </div>
  );
}
