"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { T } from "@/lib/types";

const cell = { padding: "13px 12px", borderBottom: "1px solid var(--line)", textAlign: "left" as const, verticalAlign: "top" as const };
const rows: { label: string; value: (t: T) => string }[] = [
  { label: "Average rating", value: t => t.ratingCount ? t.avg.toFixed(1) + " / 5" : "Not rated" },
  { label: "Total reviews", value: t => String(t.ratingCount || 0) },
  { label: "5-star reviews", value: t => String(t.fiveStarCount || 0) },
  { label: "Community score", value: t => String(t.score || 0) },
  { label: "Total votes", value: t => String(t.total || 0) },
  { label: "Subject", value: t => t.subject },
  { label: "Exam", value: t => t.exam },
  { label: "Institute", value: t => t.institute },
  { label: "Qualification", value: t => t.qualification || "Not added" },
  { label: "Experience", value: t => (t.experienceYears || 0) + " years" },
  { label: "Class levels", value: t => (t.classLevels || []).join(", ") || "Not added" },
  { label: "Teaching mode", value: t => t.teachingMode || "Not added" },
  { label: "Guru status", value: t => t.isGuru ? "GURU" : "Not yet" },
  { label: "Verification", value: t => t.verified ? "Verified" : "Not verified" },
];

export default function ComparePage() {
  const [teachers, setTeachers] = useState<T[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teachers?sort=stars", { cache: "no-store" })
      .then(async r => { if (!r.ok) throw new Error("Could not load teachers."); return r.json(); })
      .then(data => setTeachers(Array.isArray(data) ? data : []))
      .catch(() => setError("Unable to load teacher list. Please try again."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => teachers.filter(t => (t.name + " " + t.subject + " " + t.institute).toLowerCase().includes(query.toLowerCase())), [teachers, query]);
  const chosen = selected.map(id => teachers.find(t => t._id === id)).filter((t): t is T => Boolean(t));

  function toggle(id: string) {
    setSelected(current => current.includes(id) ? current.filter(x => x !== id) : current.length < 3 ? [...current, id] : current);
  }

  return (
    <main className="shell" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <div className="section-heading">
        <div><span className="eyebrow">SHIK-SHAK TOOL</span><h1>Compare teachers</h1><p>Select any 2 or 3 teachers to compare their ratings, votes and teaching profiles.</p></div>
        <Link className="btn ghost" href="/#explore">Back to Explore</Link>
      </div>
      <section className="panel" style={{ marginTop: 20 }}>
        <label htmlFor="compare-search">Find teachers</label>
        <input id="compare-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, subject or institute..." style={{ width: "100%", marginTop: 6 }} />
        <p className="note">{selected.length} of 3 selected. Choose at least 2 teachers.</p>
        {error && <p className="err" role="alert">{error}</p>}
        {loading ? <p>Loading teachers...</p> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 10, maxHeight: 360, overflowY: "auto" }}>
            {filtered.map(t => (
              <label key={t._id} style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid var(--line)", borderRadius: 12, padding: 12, cursor: "pointer" }}>
                <input type="checkbox" checked={selected.includes(t._id)} disabled={!selected.includes(t._id) && selected.length >= 3} onChange={() => toggle(t._id)} />
                <img src={t.photoUrl || "https://i.ibb.co/xqzpx2fn/IMG-69b42ed4-386c-4fec-9f3f-b870a816faf7.jpg"} alt="" style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover" }} />
                <span><strong>{t.name}</strong><small style={{ display: "block", color: "var(--mute)" }}>{t.subject} · {t.institute}</small></span>
              </label>
            ))}
            {!filtered.length && <p>No teachers match this search.</p>}
          </div>
        )}
      </section>
      {chosen.length >= 2 && (
        <section className="panel" style={{ marginTop: 20, overflowX: "auto" }}>
          <h2>Side-by-side comparison</h2>
          <table style={{ width: "100%", minWidth: 620, borderCollapse: "collapse" }}>
            <thead><tr><th style={cell}>Details</th>{chosen.map(t => <th key={t._id} style={cell}><Link href={"/teacher/" + t._id}>{t.name}</Link></th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.label}><th style={cell}>{row.label}</th>{chosen.map(t => <td key={t._id} style={cell}>{row.value(t)}</td>)}</tr>)}</tbody>
          </table>
        </section>
      )}
    </main>
  );
}
