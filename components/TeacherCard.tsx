"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { T, R } from "@/lib/types";

const starStr = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

export default function TeacherCard({ t, onVote, onRefresh }: {
  t: T; onVote: (id: string, cur: number, v: 1 | -1) => void; onRefresh: () => void;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rv, setRv] = useState<R[] | null>(null);
  const [st, setSt] = useState(0);
  const [tx, setTx] = useState("");
  const [msg, setMsg] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const url = `/api/teachers/${t._id}/reviews`;

  async function loadRv() {
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) throw new Error("Could not load reviews.");
      setRv(await r.json());
      setMsg("");
    } catch {
      setRv([]);
      setMsg("Could not load reviews. Please try again.");
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !rv) void loadRv();
  }

  async function post() {
    if (status !== "authenticated") return router.push("/login");
    if (!st) return setMsg("Please select a star rating first.");
    if (tx.trim().length < 5) return setMsg("Write at least 5 characters.");
    setReviewBusy(true);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stars: st, text: tx }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMsg(d.error || "Could not post review.");
      setTx("");
      setSt(0);
      setMsg("");
      await loadRv();
      onRefresh();
    } catch {
      setMsg("Network error. Your review was not submitted.");
    } finally {
      setReviewBusy(false);
    }
  }

  async function del() {
    setReviewBusy(true);
    try {
      const r = await fetch(url, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMsg(d.error || "Could not delete review.");
      await loadRv();
      onRefresh();
    } catch {
      setMsg("Network error. Could not delete review.");
    } finally {
      setReviewBusy(false);
    }
  }

  const pct = t.total ? Math.round((t.up / t.total) * 100) : 0;
  return (
    <article className="card">
      <div className="rail">
        <button className={"vbtn u" + (t.myVote === 1 ? " on" : "")} aria-pressed={t.myVote === 1} aria-label="Upvote" onClick={() => onVote(t._id, t.myVote, 1)}>▲</button>
        <div className={"score " + (t.score > 0 ? "pos" : t.score < 0 ? "neg" : "")}>{t.score}</div>
        <button className={"vbtn d" + (t.myVote === -1 ? " on" : "")} aria-pressed={t.myVote === -1} aria-label="Downvote" onClick={() => onVote(t._id, t.myVote, -1)}>▼</button>
      </div>
      <div className="cbody">
        <h3 className="tname">
  <button
    className="link"
    style={{ padding: 0, fontSize: "inherit", color: "inherit" }}
    onClick={() => router.push(`/teacher/${t._id}`)}
  >
    {t.name} →
  </button>
</h3>
        <div className="tags"><span className="tag">{t.subject}</span><span className="tag">{t.institute}</span><span className="tag">{t.exam}</span></div>
        {t.bio && <p className="bio">{t.bio}</p>}
        <div className="meter"><i style={{ width: (t.total ? pct : 50) + "%" }} /></div>
        <div className="meta">
          <span>{t.total ? `${pct}% liked it (${t.total} votes)` : "No votes yet"}</span>
          <span>{t.ratingCount ? <><span className="stars" aria-hidden="true">{starStr(t.avg)}</span> {t.avg.toFixed(1)} ({t.ratingCount} reviews)</> : "No reviews"}</span>
        </div>
        <button className="link" aria-expanded={open} onClick={toggle}>{open ? "Hide reviews" : "View and write reviews"}</button>

        {open && (
          <div>
            {rv === null ? <p className="note">Loading...</p>
              : rv.length ? rv.map((r) => (
                <div className="rv" key={r.id}>
                  <span className="stars" aria-hidden="true">{starStr(r.stars)}</span> <b>{r.name}</b><br />{r.text}
                  {r.mine && <> <button className="link dng" onClick={del} disabled={reviewBusy}>Delete</button></>}
                </div>))
              : <p className="note">Be the first to write a review.</p>}
            <div className="rv">
              <label>Your rating</label>
              <div className="pick">{[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className={n <= st ? "on" : ""} aria-label={`${n} star`} onClick={() => setSt(n)}>★</button>))}
              </div>
              <textarea style={{ width: "100%", background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 10, padding: 10, marginTop: 6 }}
                maxLength={500} placeholder="Teaching style, notes, doubts, speed..." value={tx} onChange={(e) => setTx(e.target.value)} />
              {msg && <div className="err" role="alert">{msg}</div>}
              <button className="btn sm" style={{ marginTop: 8 }} onClick={post} disabled={reviewBusy}>{reviewBusy ? "Please wait..." : "Post review"}</button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
