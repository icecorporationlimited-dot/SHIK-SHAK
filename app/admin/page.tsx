"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
type Teacher = { _id: string; name: string; subject: string; institute: string; exam: string; verified: boolean; photoUrl?: string; email?: string };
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
  async function updatePhoto(id: string, file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 600000) { setError("Choose JPG, PNG or WebP up to 600 KB."); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(id);
      try {
        const response = await fetch("/api/admin/teachers/" + id, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ photoUrl: String(reader.result || "") }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) { setError(result.error || "Photo update failed."); return; }
        setItems(old => old.map(t => t._id === id ? { ...t, photoUrl: result.teacher.photoUrl } : t));
      } catch { setError("Network error while updating photo."); }
      finally { setBusy(""); }
    };
    reader.onerror = () => setError("Could not read the selected photo.");
    reader.readAsDataURL(file);
  }
  if (status === "loading" || (status === "authenticated" && !role)) return <div className="panel">Loading admin dashboard...</div>;
  if (status === "authenticated" && role !== "admin") return <div className="panel"><h2>Admin access required</h2></div>;
  return <section><div className="section-heading"><div><span className="eyebrow">SHIK-SHAK CONTROL CENTRE</span><h1>Teacher verification</h1><p>Review public teacher profiles and manage verification badges.</p></div><button className="btn" onClick={() => router.push("/#explore")}>+ Add teacher</button></div>
    {error && <div className="err" role="alert">{error}</div>}
    <div className="panel"><strong>{items.length} teacher profiles</strong><p className="note">Verified profiles display a green check badge. Admin can also upload or replace teacher profile photos.</p>
    {items.map(t => <article key={t._id} className="rv" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
      <div className="admin-teacher-row">{t.photoUrl ? <img className="teacher-card-photo" src={t.photoUrl} alt={t.name} /> : <div className="teacher-card-photo teacher-card-fallback">{t.name.slice(0,1).toUpperCase()}</div>}<div><strong>{t.name} {t.verified ? <span className="verified-badge" title="Verified teacher">✓ Verified</span> : <span className="tag">Pending verification</span>}</strong><div className="note">{t.subject} · {t.institute} · {t.exam}</div><label className="link">Add / change photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => void updatePhoto(t._id, e.target.files?.[0])} /></label></div></div>
      <button className="btn sm" disabled={busy === t._id} onClick={() => void verify(t._id, !t.verified)}>{busy === t._id ? "Saving..." : t.verified ? "Remove verification" : "Verify teacher"}</button>
    </article>)}
    {!items.length && <p className="note">No teacher profiles found.</p>}</div>
  </section>;
}
