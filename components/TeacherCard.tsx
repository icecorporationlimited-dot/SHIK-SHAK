"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { T, R } from "@/lib/types";
import ReportButton from "@/components/ReportButton";

const DEFAULT_TEACHER_AVATAR = "https://i.ibb.co/xqzpx2fn/IMG-69b42ed4-386c-4fec-9f3f-b870a816faf7.jpg";
const VERIFIED_BADGE = "https://i.ibb.co/ds6Mpqgw/verified-symbol-icon.png";
const starStr = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));

export default function TeacherCard({ t, onVote, onRefresh }: {
  t: T; onVote: (id: string, cur: number, v: 1 | -1) => void; onRefresh: () => void;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rv, setRv] = useState<R[] | null>(null);
  const [reviewLoadError, setReviewLoadError] = useState(false);
  const [st, setSt] = useState(0);
  const [tx, setTx] = useState("");
  const [msg, setMsg] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const url = "/api/teachers/" + t._id + "/reviews";

  async function loadRv() {
    setReviewLoadError(false);
    try {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load reviews.");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid reviews response.");
      setRv(data); setMsg("");
    } catch { setRv(null); setReviewLoadError(true); setMsg("Could not load reviews. Please try again."); }
  }

  function toggle() {
    const next = !open; setOpen(next);
    if (next && rv === null && !reviewLoadError) void loadRv();
  }

  async function post() {
    if (status !== "authenticated") return router.push("/login");
    if (!st) return setMsg("Please select a star rating first.");
    if (tx.trim().length < 5) return setMsg("Write at least 5 characters.");
    setReviewBusy(true);
    try {
      const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stars: st, text: tx }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return setMsg(data.error || "Could not post review.");
      setTx(""); setSt(0); setMsg(""); await loadRv(); onRefresh();
    } catch { setMsg("Network error. Your review was not submitted."); }
    finally { setReviewBusy(false); }
  }

  async function del() {
    setReviewBusy(true);
    try {
      const response = await fetch(url, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return setMsg(data.error || "Could not delete review.");
      await loadRv(); onRefresh();
    } catch { setMsg("Network error. Could not delete review."); }
    finally { setReviewBusy(false); }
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
          <img className="teacher-card-photo" src={t.photoUrl || DEFAULT_TEACHER_AVATAR} alt="" />
          <button className="link" style={{ padding: 0, fontSize: "inherit", color: "inherit" }} onClick={() => router.push("/teacher/" + t._id)}>
            {t.name} {t.verified && <img className="verified-badge-image" src={VERIFIED_BADGE} alt="Verified teacher" title="Verified teacher" />}
          </button>
          {t.isGuru && <span title="20 or more genuine 5-star reviews" style={{ marginLeft: 7, borderRadius: 999, padding: "3px 8px", background: "#fff4cf", color: "#815400", border: "1px solid #e6c66f", fontSize: 11, fontWeight: 800 }}>★ GURU</span>}
        </h3>
        <div className="tags"><span className="tag">{t.subject}</span><span className="tag">{t.institute}</span><span className="tag">{t.exam}</span></div>
        {t.bio && <p className="bio">{t.bio}</p>}
        <div className="meter"><i style={{ width: (t.total ? pct : 50) + "%" }} /></div>
        <div className="meta">
          <span>{t.total ? pct + "% liked it (" + t.total + " votes)" : "No votes yet"}</span>
          <span>{t.ratingCount ? <><span className="stars" aria-hidden="true">{starStr(t.avg)}</span> {t.avg.toFixed(1)} ({t.ratingCount} reviews)</> : "No reviews"}</span>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button className="link" aria-expanded={open} onClick={toggle}>{open ? "Hide reviews" : "View and write reviews"}</button>
          <button className="link" onClick={() => router.push("/compare")}>Compare</button>
          <ReportButton targetType="teacher" targetId={t._id} teacherId={t._id} />
        </div>
        {open && (
          <div>
            {reviewLoadError ? <div className="note" role="alert">Could not load reviews. <button className="link" onClick={() => void loadRv()}>Retry</button></div>
              : rv === null ? <p className="note">Loading...</p>
              : rv.length ? rv.map(review => (
                <div className="rv" key={review.id}>
                  <span className="stars" aria-hidden="true">{starStr(review.stars)}</span> <b>{review.name}</b><br />{review.text}
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                    {review.mine && <button className="link dng" onClick={del} disabled={reviewBusy}>Delete</button>}
                    <ReportButton targetType="review" targetId={review.id} teacherId={t._id} />
                  </div>
                </div>
              )) : <p className="note">Be the first to write a review.</p>}
            <div className="rv">
              <label>Your rating</label>
              <div className="pick">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" className={n <= st ? "on" : ""} aria-label={n + " star"} onClick={() => setSt(n)}>★</button>)}</div>
              <textarea style={{ width: "100%", background: "var(--surface)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: 10, padding: 10, marginTop: 6 }} maxLength={500} placeholder="Teaching style, notes, doubts, speed..." value={tx} onChange={e => setTx(e.target.value)} />
              {msg && <div className="err" role="alert">{msg}</div>}
              <button className="btn sm" style={{ marginTop: 8 }} onClick={post} disabled={reviewBusy}>{reviewBusy ? "Please wait..." : "Post review"}</button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
