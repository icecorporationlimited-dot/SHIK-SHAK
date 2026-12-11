"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { R } from "@/lib/types";

type Qualification = { title: string; institution: string; year: string };
type Batch = { name: string; exam: string; mode: "Online" | "Offline" | "Hybrid"; language: string; description: string; active: boolean };
type GalleryPhoto = { url: string; caption: string };

type TeacherData = {
  _id: string;
  name: string;
  subject: string;
  institute: string;
  exam: string;
  bio: string;
  profilePhotoUrl: string;
  coverPhotoUrl: string;
  gallery: GalleryPhoto[];
  qualifications: Qualification[];
  experienceYears: number;
  experienceSummary: string;
  batches: Batch[];
  languages: string[];
  achievements: string[];
  up: number;
  down: number;
  score: number;
  total: number;
  avg: number;
  ratingCount: number;
  myVote: number;
  canEdit: boolean;
};

type ProfileDraft = {
  bio: string;
  profilePhotoUrl: string;
  coverPhotoUrl: string;
  galleryText: string;
  qualificationsText: string;
  experienceYears: string;
  experienceSummary: string;
  batchesText: string;
  languagesText: string;
  achievementsText: string;
};

const lines = (value: string) => value.split("\n").map((line) => line.trim()).filter(Boolean);
const fields = (line: string) => line.split("|").map((part) => part.trim());

function toDraft(t: TeacherData): ProfileDraft {
  return {
    bio: t.bio || "",
    profilePhotoUrl: t.profilePhotoUrl || "",
    coverPhotoUrl: t.coverPhotoUrl || "",
    galleryText: (t.gallery || []).map((p) => `${p.url} | ${p.caption || ""}`).join("\n"),
    qualificationsText: (t.qualifications || []).map((q) => `${q.title} | ${q.institution || ""} | ${q.year || ""}`).join("\n"),
    experienceYears: String(t.experienceYears || 0),
    experienceSummary: t.experienceSummary || "",
    batchesText: (t.batches || []).map((b) => `${b.name} | ${b.exam || ""} | ${b.mode} | ${b.language || ""} | ${b.description || ""} | ${b.active ? "Active" : "Completed"}`).join("\n"),
    languagesText: (t.languages || []).join(", "),
    achievementsText: (t.achievements || []).join("\n"),
  };
}

export default function ProfileClient({ teacher: initial }: { teacher: TeacherData }) {
  const [t, setT] = useState(initial);
  const [reviews, setReviews] = useState<R[]>([]);
  const [stars, setStars] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(initial));

  const { status } = useSession();
  const router = useRouter();
  const reviewUrl = `/api/teachers/${t._id}/reviews`;

  async function loadReviews() {
    try {
      const r = await fetch(reviewUrl, { cache: "no-store" });
      if (r.ok) setReviews(await r.json());
      else setMessage("Could not load reviews.");
    } catch {
      setMessage("Could not load reviews.");
    }
  }

  useEffect(() => { void loadReviews(); }, [reviewUrl]);

  async function vote(value: 1 | -1) {
    if (status !== "authenticated") return router.push("/login");
    const next = t.myVote === value ? 0 : value;
    setBusy(true);
    try {
      const r = await fetch(`/api/teachers/${t._id}/vote`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: next }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMessage(d.error || "Vote failed.");
      setT((old) => ({ ...old, up: d.up, down: d.down, score: d.score, total: d.up + d.down, myVote: d.myVote }));
      setMessage("");
    } catch {
      setMessage("Unable to vote. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitReview() {
    if (status !== "authenticated") return router.push("/login");
    if (!stars) return setMessage("Select a star rating.");
    if (reviewText.trim().length < 5) return setMessage("Write at least 5 characters.");
    setBusy(true);
    try {
      const r = await fetch(reviewUrl, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ stars, text: reviewText }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMessage(d.error || "Review failed.");
      setReviewText("");
      setStars(0);
      setMessage("Review published!");
      await loadReviews();
      const profile = await fetch(`/api/teachers/${t._id}`, { cache: "no-store" });
      if (profile.ok) {
        const updated = await profile.json();
        setT((old) => ({ ...old, avg: updated.avg, ratingCount: updated.ratingCount }));
      }
    } catch {
      setMessage("Unable to submit review.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteReview() {
    if (!confirm("Delete your review?")) return;
    setBusy(true);
    try {
      const r = await fetch(reviewUrl, { method: "DELETE" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMessage(d.error || "Could not delete your review.");
      await loadReviews();
      const profile = await fetch(`/api/teachers/${t._id}`, { cache: "no-store" });
      if (profile.ok) {
        const updated = await profile.json();
        setT((old) => ({ ...old, avg: updated.avg, ratingCount: updated.ratingCount }));
      }
      setMessage("Review deleted.");
    } catch {
      setMessage("Network error. Could not delete your review.");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    setBusy(true);
    setMessage("");
    try {
      const gallery = lines(draft.galleryText).map((line) => {
        const [url, caption = ""] = fields(line);
        return { url, caption };
      });
      const qualifications = lines(draft.qualificationsText).map((line) => {
        const [title, institution = "", year = ""] = fields(line);
        return { title, institution, year };
      });
      const batches = lines(draft.batchesText).map((line) => {
        const [name, exam = "", rawMode = "Online", language = "", description = "", state = "Active"] = fields(line);
        const mode = ["Online", "Offline", "Hybrid"].includes(rawMode) ? rawMode : "Online";
        return { name, exam, mode, language, description, active: state.toLowerCase() !== "completed" };
      });
      const payload = {
        bio: draft.bio,
        profilePhotoUrl: draft.profilePhotoUrl,
        coverPhotoUrl: draft.coverPhotoUrl,
        gallery,
        qualifications,
        experienceYears: Number(draft.experienceYears),
        experienceSummary: draft.experienceSummary,
        batches,
        languages: draft.languagesText.split(",").map((x) => x.trim()).filter(Boolean),
        achievements: lines(draft.achievementsText),
      };
      const r = await fetch(`/api/teachers/${t._id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setMessage(d.error || "Could not save profile.");
      const refreshed = await fetch(`/api/teachers/${t._id}`, { cache: "no-store" });
      if (refreshed.ok) {
        const updated = await refreshed.json();
        setT((old) => ({ ...old, ...updated }));
        setDraft(toDraft({ ...t, ...updated }));
      }
      setEditing(false);
      setMessage("Teacher profile updated.");
    } catch {
      setMessage("Unable to save profile. Check your connection and photo URLs.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: t.name + " | SHIK-SHAK", url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setMessage("Profile link copied!");
      }
    } catch {
      setMessage("Sharing cancelled.");
    }
  }

  const pct = t.total ? Math.round((t.up / t.total) * 100) : 0;
  const setField = (key: keyof ProfileDraft, value: string) => setDraft((old) => ({ ...old, [key]: value }));

  return (
    <div className="profile-page">
      <button className="link" onClick={() => router.back()}>← Back to Explore</button>

      <section className="profile-cover" style={t.coverPhotoUrl ? { backgroundImage: `linear-gradient(90deg, rgba(10,20,32,.88), rgba(10,20,32,.28)), url("${t.coverPhotoUrl}")` } : undefined}>
        <div className="profile-cover-content">
          <div className="profile-avatar profile-avatar-photo" role="img" aria-label={t.name} style={t.profilePhotoUrl ? { backgroundImage: `url("${t.profilePhotoUrl}")` } : undefined}>
            {!t.profilePhotoUrl && t.name.charAt(0).toUpperCase()}
          </div>
          <div className="profile-heading">
            <span className="eyebrow">SHIK-SHAK TEACHER PROFILE</span>
            <h1>{t.name}</h1>
            <div className="tags"><span className="tag">{t.subject}</span><span className="tag">{t.institute}</span><span className="tag">{t.exam}</span></div>
            <p>{t.bio || "Teacher profile and student community feedback."}</p>
          </div>
          <div className="profile-actions">
            <button className="btn ghost" onClick={share}>↗ Share Profile</button>
            {t.canEdit && <button className="btn" onClick={() => { setDraft(toDraft(t)); setEditing((v) => !v); }}>{editing ? "Close editor" : "Edit profile"}</button>}
          </div>
        </div>
      </section>

      {editing && t.canEdit && (
        <section className="panel profile-editor">
          <div className="section-heading"><div><span className="eyebrow">PROFILE MANAGEMENT</span><h2>Edit teacher portfolio</h2><p>Use secure https image links. One item per line in the list fields.</p></div></div>
          <div className="grid2">
            <div className="full"><label>Short introduction (max 200 characters)</label><textarea maxLength={200} value={draft.bio} onChange={(e) => setField("bio", e.target.value)} /></div>
            <div><label>Profile photo URL</label><input value={draft.profilePhotoUrl} onChange={(e) => setField("profilePhotoUrl", e.target.value)} placeholder="https://..." /></div>
            <div><label>Cover photo URL</label><input value={draft.coverPhotoUrl} onChange={(e) => setField("coverPhotoUrl", e.target.value)} placeholder="https://..." /></div>
            <div className="full"><label>Teaching experience (years)</label><input type="number" min="0" max="60" value={draft.experienceYears} onChange={(e) => setField("experienceYears", e.target.value)} /></div>
            <div className="full"><label>Experience summary</label><textarea maxLength={1000} value={draft.experienceSummary} onChange={(e) => setField("experienceSummary", e.target.value)} placeholder="Teaching journey, expertise, notable experience..." /></div>
            <div className="full"><label>Qualifications — one per line: Degree | Institution | Year</label><textarea value={draft.qualificationsText} onChange={(e) => setField("qualificationsText", e.target.value)} placeholder={"M.Sc. Physics | Delhi University | 2018\nB.Ed. | ... | 2020"} /></div>
            <div className="full"><label>Batches — one per line: Name | Exam | Mode | Language | Description | Active/Completed</label><textarea value={draft.batchesText} onChange={(e) => setField("batchesText", e.target.value)} placeholder={"JEE Advanced 2027 | JEE | Online | Hindi | Complete physics course | Active"} /></div>
            <div className="full"><label>Photo gallery — one per line: https://photo-url | Caption</label><textarea value={draft.galleryText} onChange={(e) => setField("galleryText", e.target.value)} placeholder={"https://... | Classroom session"} /></div>
            <div><label>Languages (comma separated)</label><input value={draft.languagesText} onChange={(e) => setField("languagesText", e.target.value)} placeholder="Hindi, English" /></div>
            <div><label>Achievements — one per line</label><textarea value={draft.achievementsText} onChange={(e) => setField("achievementsText", e.target.value)} placeholder={"Published author\nAcademic award"} /></div>
          </div>
          <p className="note">Only the teacher who created this listing or an admin can edit it. Photo links are externally hosted; direct file uploads need a storage provider integration.</p>
          <div className="form-actions"><button className="btn" disabled={busy} onClick={saveProfile}>{busy ? "Saving..." : "Save profile"}</button><button className="btn ghost" disabled={busy} onClick={() => setEditing(false)}>Cancel</button></div>
        </section>
      )}

      <section className="profile-stats">
        <div className="profile-stat"><span>Community Score</span><strong>{t.score}</strong></div>
        <div className="profile-stat"><span>Average Rating</span><strong>{t.ratingCount ? t.avg.toFixed(1) + "/5" : "—"}</strong></div>
        <div className="profile-stat"><span>Total Votes</span><strong>{t.total}</strong></div>
        <div className="profile-stat"><span>Years Teaching</span><strong>{t.experienceYears || 0}+</strong></div>
      </section>

      <section className="panel">
        <div className="section-heading"><div><span className="eyebrow">COMMUNITY VOTING</span><h2>Student opinion</h2></div><strong>{pct}% liked</strong></div>
        <div className="meter"><i style={{ width: pct + "%" }} /></div>
        <div className="vote-actions">
          <button className={"btn " + (t.myVote === 1 ? "" : "ghost")} disabled={busy} onClick={() => vote(1)}>▲ Upvote ({t.up})</button>
          <button className={"btn " + (t.myVote === -1 ? "" : "ghost")} disabled={busy} onClick={() => vote(-1)}>▼ Downvote ({t.down})</button>
        </div>
        <p className="note">Votes represent community sentiment; read written reviews and qualifications before choosing a teacher.</p>
      </section>

      <section className="profile-detail-grid">
        <div className="panel">
          <span className="eyebrow">ACADEMIC BACKGROUND</span><h2>Qualifications</h2><p className="note">Qualifications and achievements are supplied by the profile owner and are not independently verified by SHIK-SHAK.</p>
          {t.qualifications?.length ? t.qualifications.map((q, i) => <div className="profile-item" key={i}><strong>{q.title}</strong><span>{q.institution}</span><small>{q.year}</small></div>) : <p className="note">Qualifications have not been added yet.</p>}
        </div>
        <div className="panel">
          <span className="eyebrow">TEACHING JOURNEY</span><h2>Experience</h2>
          <strong className="profile-experience">{t.experienceYears || 0}+ years</strong>
          <p>{t.experienceSummary || "Experience details have not been added yet."}</p>
          <div className="profile-tags">{(t.languages || []).map((language) => <span className="tag" key={language}>{language}</span>)}</div>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading"><div><span className="eyebrow">COURSES & PROGRAMS</span><h2>Current batches</h2></div><span>{t.batches?.length || 0} listed</span></div>
        {t.batches?.length ? <div className="profile-batch-grid">{t.batches.map((batch, i) => <article className="profile-batch" key={i}><div className="profile-batch-top"><span className="tag">{batch.exam || t.exam}</span><span className={batch.active ? "profile-status active" : "profile-status"}>{batch.active ? "Active" : "Completed"}</span></div><h3>{batch.name}</h3><p>{batch.description || "Batch details not provided."}</p><div className="meta"><span>{batch.mode}</span><span>{batch.language}</span></div></article>)}</div> : <p className="note">No batches have been listed yet.</p>}
      </section>

      <section className="panel">
        <span className="eyebrow">RECOGNITION</span><h2>Achievements</h2>
        {t.achievements?.length ? <ul className="profile-achievements">{t.achievements.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="note">No achievements have been added yet.</p>}
      </section>

      <section className="panel">
        <div className="section-heading"><div><span className="eyebrow">PHOTO GALLERY</span><h2>Teaching moments</h2></div><span>{t.gallery?.length || 0} photos</span></div>
        {t.gallery?.length ? <div className="profile-gallery">{t.gallery.map((photo, i) => <figure key={i}><div role="img" aria-label={photo.caption || "Teacher gallery photo"} className="profile-gallery-photo" style={{ backgroundImage: `url("${photo.url}")` }} /><figcaption>{photo.caption}</figcaption></figure>)}</div> : <p className="note">No photos added yet.</p>}
      </section>

      <section className="panel">
        <span className="eyebrow">STUDENT FEEDBACK</span><h2>Write a review</h2>
        <label>Your rating</label>
        <div className="pick profile-stars">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" className={n <= stars ? "on" : ""} onClick={() => setStars(n)} aria-label={`${n} stars`}>★</button>)}</div>
        <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} maxLength={500} placeholder="Share your honest experience with this teacher..." />
        <button className="btn" disabled={busy} onClick={submitReview} style={{ marginTop: 12 }}>Publish Review</button>
        {message && <p className="note" role="status">{message}</p>}
      </section>

      <section className="panel">
        <div className="section-heading"><div><span className="eyebrow">COMMUNITY VOICES</span><h2>Student reviews</h2></div><span>{reviews.length} reviews</span></div>
        {reviews.length === 0 ? <p className="note">No reviews yet. Be the first!</p> : reviews.map((r) => <article className="rv" key={r.id}><div className="review-top"><strong>{r.name}</strong><span className="stars">{"★".repeat(r.stars)}{"☆".repeat(5-r.stars)}</span></div><p>{r.text}</p>{r.mine && <button className="link dng" disabled={busy} onClick={deleteReview}>Delete my review</button>}</article>)}
      </section>
    </div>
  );
}
