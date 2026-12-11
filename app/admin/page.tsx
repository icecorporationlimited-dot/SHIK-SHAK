"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
type Teacher = { _id: string; name: string; subject: string; institute: string; exam: string; verified: boolean; email?: string };
export default function AdminPage() {
  const { data, status } = useSession(); const router = useRouter();
  const [items, setItems] = useState<Teacher[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState("");
  const role = (data?.user as { role?: string } | undefined)?.role;
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/teachers", { cache: "no-store" }); const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || "Could not load admin data."); return; } setItems(d); setError("");
  }, []);
  useEffect(() => { if (status === "unauthenticated") router.replace("/login"); if (role === "admin") void load(); }, [status, role, router, load]);
  async function verify(id: string, verified: boolean) {
    setBusy(id); setError("");
    try { const r = await fetch("/api/admin/teachers/" + id, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ verified }) }); const d = await r.json().catch(() => ({})); if (!r.ok) { setError(d.error || "Update failed."); return; } setItems(old => old.map(t => t._id === id ? { ...t, verified } : t)); }
    catch { setError("Network error."); } finally { setBusy(""); }
  }
  if (status === "loading" || (status === "authenticated" && !role)) return <div className="panel">Loading admin dashboard...</div>;
  if (status === "authenticated" && role !== "admin") return <div className="panel"><h2>Admin access required</h2></div>;
  return <section><div className="section-heading"><div><span className="eyebrow">SHIK-SHAK CONTROL CENTRE</span><h1>Teacher verification</h1><p>Review public teacher profiles and manage verification badges.</p></div><button className="btn" onClick={() => router.push("/#explore")}>+ Add teacher</button></div>
    {error && <div className="err" role="alert">{error}</div>}
    <div className="panel"><strong>{items.length} teacher profiles</strong><p className="note">Verified profiles display a blue verification badge throughout SHIK-SHAK.</p>
    {items.map(t => <article key={t._id} className="rv" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <div><strong>{t.name} {t.verified ? <span className="verified-badge" title="Verified teacher">✓ Verified</span> : <span className="tag">Pending verification</span>}</strong><div className="note">{t.subject} · {t.institute} · {t.exam}</div></div>
      <button className="btn sm" disabled={busy === t._id} onClick={() => void verify(t._id, !t.verified)}>{busy === t._id ? "Saving..." : t.verified ? "Remove verification" : "Verify teacher"}</button>
    </article>)}
    {!items.length && <p className="note">No teacher profiles found.</p>}</div>
  </section>;
}
