"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { SUBJECTS, EXAMS } from "@/lib/consts";
export default function Register() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<"student" | "teacher">("student");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const r = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(data.error || "Sign up failed."); return; }
      const login = await signIn("credentials", { email: f.email, password: f.password, redirect: false });
      if (login?.error) { setErr("Account created. Please log in with your new credentials."); router.push("/login"); return; }
      router.push("/"); router.refresh();
    } catch { setErr("Unable to create your account right now. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="auth panel">
    <h2>Create your SHIK-SHAK account</h2>
    <p className="note">Join as a student or create your public teacher profile.</p>
    <form onSubmit={submit}>
      <div><label htmlFor="n">Full name</label><input id="n" name="name" required minLength={2} maxLength={40} autoComplete="name" /></div>
      <div><label htmlFor="e">Email</label><input id="e" name="email" type="email" required autoComplete="email" /></div>
      <div><label htmlFor="p">Password (at least 8 characters)</label><input id="p" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></div>
      <div><label htmlFor="role">I want to join as</label><select id="role" name="role" value={role} onChange={e => setRole(e.target.value as "student" | "teacher")}><option value="student">Student</option><option value="teacher">Teacher</option></select></div>
      {role === "teacher" && <div className="panel" style={{ margin: 0 }}>
        <h3>Public teacher profile</h3>
        <p className="note">Your profile will appear in Explore after registration. It starts as unverified until an admin reviews it.</p>
        <div><label htmlFor="subject">Main subject</label><select id="subject" name="subject" required defaultValue=""><option value="" disabled>Select subject</option>{SUBJECTS.map(x => <option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="exam">Exam / curriculum</label><select id="exam" name="exam" required defaultValue=""><option value="" disabled>Select exam</option>{EXAMS.map(x => <option key={x}>{x}</option>)}</select></div>
        <div><label htmlFor="institute">Institute / teaching channel</label><input id="institute" name="institute" required minLength={2} maxLength={80} placeholder="Institute name or Independent" /></div>
        <div><label htmlFor="bio">Short introduction</label><textarea id="bio" name="bio" maxLength={500} placeholder="Your teaching approach and experience..." /></div>
      </div>}
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn" disabled={busy}>{busy ? "Please wait..." : "Create account"}</button>
    </form>
    <p className="note">Already have an account? <Link href="/login" className="link">Login</Link></p>
  </div>;
}
