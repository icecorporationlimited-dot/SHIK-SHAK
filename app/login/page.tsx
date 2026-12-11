"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    try {
      const r = await signIn("credentials", { email: f.get("email") as string, password: f.get("password") as string, redirect: false });
      if (r?.error) setErr("Incorrect email or password.");
      else { router.push("/"); router.refresh(); }
    } catch {
      setErr("Unable to sign in right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth panel">
      <h2>Login to SHIK-SHAK</h2>
      <form onSubmit={submit}>
        <div><label htmlFor="e">Email</label><input id="e" name="email" type="email" required autoComplete="email" /></div>
        <div><label htmlFor="p">Password</label><input id="p" name="password" type="password" required autoComplete="current-password" /></div>
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? "Please wait..." : "Login"}</button>
      </form>
      <p className="note">No account yet? <Link href="/register" className="link">Sign up</Link></p>
    </div>
  );
}
