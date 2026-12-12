"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type ReportItem = {
  id: string; targetType: "teacher" | "review"; targetId: string; reason: string; details: string;
  status: "pending" | "under_review" | "resolved" | "rejected"; adminNote: string;
  createdAt: string; reporter: { name?: string; email?: string } | null;
  teacher: { name?: string; subject?: string; institute?: string } | null;
};

export default function AdminReportsPage() {
  const { data, status } = useSession();
  const router = useRouter();
  const role = (data?.user as { role?: string } | undefined)?.role;
  const [items, setItems] = useState<ReportItem[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/reports", { cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || "Could not load reports."); return; }
    setItems(d); setError("");
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
    if (role === "admin") void load();
  }, [status, role, router, load]);

  async function update(id: string, nextStatus: ReportItem["status"], hide: boolean) {
    setBusy(id); setError("");
    try {
      const r = await fetch("/api/admin/reports/" + id, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: nextStatus, action: hide ? "hide_content" : "none", adminNote: notes[id] || "" }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error || "Could not update report."); return; }
      setItems(old => old.map(item => item.id === id ? { ...item, status: nextStatus, adminNote: notes[id] || "" } : item));
    } catch { setError("Network error."); } finally { setBusy(""); }
  }

  if (status === "loading" || (status === "authenticated" && !role)) return <main className="shell"><p>Loading...</p></main>;
  if (status === "authenticated" && role !== "admin") return <main className="shell"><h2>Admin access required</h2></main>;

  return (
    <main className="shell" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div className="section-heading"><div><span className="eyebrow">SHIK-SHAK CONTROL CENTRE</span><h1>Content reports</h1><p>Review reports submitted by students and teachers.</p></div><button className="btn ghost" onClick={() => router.push("/admin")}>Back to admin</button></div>
      {error && <p className="err" role="alert">{error}</p>}
      <section className="panel" style={{ marginTop: 18 }}>
        <p className="note">{items.filter(i => i.status === "pending").length} pending reports · {items.length} total</p>
        {items.map(item => (
          <article className="rv" key={item.id} style={{ display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <strong>{item.targetType === "teacher" ? "Teacher profile" : "Student review"} · {item.teacher?.name || "Unknown teacher"}</strong>
              <span className="tag">{item.status.replace("_", " ")}</span>
            </div>
            <div className="note">Reason: {item.reason.replaceAll("_", " ")} · Reported by: {item.reporter?.name || item.reporter?.email || "User"}</div>
            {item.details && <p>{item.details}</p>}
            <textarea rows={2} maxLength={500} placeholder="Internal admin note (optional)" value={notes[item.id] ?? item.adminNote ?? ""} onChange={e => setNotes(old => ({ ...old, [item.id]: e.target.value }))} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn sm ghost" disabled={busy === item.id} onClick={() => void update(item.id, "under_review", false)}>Under review</button>
              <button className="btn sm" disabled={busy === item.id} onClick={() => void update(item.id, "resolved", false)}>Resolve</button>
              <button className="btn sm ghost" disabled={busy === item.id} onClick={() => void update(item.id, "resolved", true)}>Remove reported content</button>
              <button className="btn sm ghost" disabled={busy === item.id} onClick={() => void update(item.id, "rejected", false)}>Reject</button>
            </div>
          </article>
        ))}
        {!items.length && <p className="note">No reports have been submitted.</p>}
      </section>
    </main>
  );
}
