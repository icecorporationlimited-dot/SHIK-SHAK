"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import type { R, TeacherDetails } from "@/lib/types";
import AdvancedTeacherDetails from "./AdvancedTeacherDetails";

const DEFAULT_TEACHER_AVATAR = "https://i.ibb.co/xqzpx2fn/IMG-69b42ed4-386c-4fec-9f3f-b870a816faf7.jpg";
const VERIFIED_BADGE = "https://i.ibb.co/ds6Mpqgw/verified-symbol-icon.png";

type TeacherData = {
  _id: string;
  name: string;
  subject: string;
  institute: string;
  exam: string;
  bio: string;
  photoUrl: string;
  verified: boolean;
  up: number;
  down: number;
  score: number;
  total: number;
  avg: number;
  ratingCount: number;
  myVote: number;
  canEdit: boolean;
  details: TeacherDetails;
};

export default function ProfileClient({
  teacher: initial,
}: {
  teacher: TeacherData;
}) {
  const [t, setT] = useState(initial);
  const [reviews, setReviews] = useState<R[] | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);
  const [stars, setStars] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const { status } = useSession();
  const router = useRouter();

  const reviewUrl = `/api/teachers/${t._id}/reviews`;

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError(false);
    try {
      const response = await fetch(reviewUrl, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load reviews.");
      const data: R[] = await response.json();
      if (!Array.isArray(data)) throw new Error("Invalid reviews response.");
      setReviews(data);
    } catch {
      setReviewsError(true);
    } finally {
      setReviewsLoading(false);
    }
  }, [reviewUrl]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function vote(value: 1 | -1) {
    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    const next = t.myVote === value ? 0 : value;

    setBusy(true);

    try {
      const r = await fetch(`/api/teachers/${t._id}/vote`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: next }),
      });

      const d = await r.json();

      if (!r.ok) {
        setMessage(d.error || "Vote failed.");
        return;
      }

      setT(old => ({
        ...old,
        up: d.up,
        down: d.down,
        score: d.score,
        total: d.up + d.down,
        myVote: d.myVote,
      }));
      setMessage("");
    } catch {
      setMessage("Unable to vote.");
    } finally {
      setBusy(false);
    }
  }

  async function submitReview() {
    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    if (!stars) {
      setMessage("Select a star rating.");
      return;
    }
    if (reviewText.trim().length < 5) {
      setMessage("Write at least 5 characters.");
      return;
    }

    setBusy(true);

    try {
      const r = await fetch(reviewUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stars,
          text: reviewText,
        }),
      });

      const d = await r.json();

      if (!r.ok) {
        setMessage(d.error || "Review failed.");
        return;
      }

      setReviewText("");
      setStars(0);
      setMessage("Review published!");
      await loadReviews();

      const profile = await fetch(`/api/teachers/${t._id}`);
      if (profile.ok) {
        const updated = await profile.json();
        setT(old => ({
          ...old,
          avg: updated.avg,
          ratingCount: updated.ratingCount,
        }));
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
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMessage(data.error || "Could not delete your review.");
        return;
      }
      await loadReviews();
      const profile = await fetch(`/api/teachers/${t._id}`, { cache: "no-store" });
      if (profile.ok) {
        const updated = await profile.json();
        setT(old => ({ ...old, avg: updated.avg, ratingCount: updated.ratingCount }));
      }
      setMessage("Review deleted.");
    } catch {
      setMessage("Network error. Could not delete your review.");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const url = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: t.name + " | SHIK-SHAK",
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Profile link copied!");
      }
    } catch {
      setMessage("Sharing cancelled.");
    }
  }

  const pct = t.total
    ? Math.round((t.up / t.total) * 100)
    : 0;

  return (
    <div className="profile-page">
      <button className="link" onClick={() => router.back()}>
        ← Back to Explore
      </button>

      <section className="profile-hero">
        <img className="profile-avatar profile-avatar-image" src={t.photoUrl || DEFAULT_TEACHER_AVATAR} alt={t.name} />

        <div className="profile-heading">
          <span className="eyebrow">SHIK-SHAK TEACHER PROFILE</span>
          <h1>{t.name} {t.verified && <img className="verified-badge-image" src={VERIFIED_BADGE} alt="Verified teacher" title="Verified teacher" />}</h1>

          <div className="tags">
            <span className="tag">{t.subject}</span>
            <span className="tag">{t.institute}</span>
            <span className="tag">{t.exam}</span>
          </div>

          <p>{t.bio || "No introduction added yet."}</p>
        </div>

        <button className="btn ghost" onClick={share}>
          ↗ Share Profile
        </button>
      </section>

      <AdvancedTeacherDetails teacherId={t._id} initial={initial.details} canEdit={initial.canEdit}
        initialProfile={{ name: t.name, subject: t.subject, institute: t.institute, exam: t.exam, bio: t.bio }} />

      <section className="profile-stats">
        <div className="profile-stat">
          <span>Community Score</span>
          <strong>{t.score}</strong>
        </div>

        <div className="profile-stat">
          <span>Average Rating</span>
          <strong>{t.ratingCount ? t.avg.toFixed(1) + "/5" : "—"}</strong>
        </div>

        <div className="profile-stat">
          <span>Total Votes</span>
          <strong>{t.total}</strong>
        </div>

        <div className="profile-stat">
          <span>Reviews</span>
          <strong>{t.ratingCount}</strong>
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COMMUNITY VOTING</span>
            <h2>Student opinion</h2>
          </div>
          <strong>{pct}% liked</strong>
        </div>

        <div className="meter">
          <i style={{ width: pct + "%" }} />
        </div>

        <div className="vote-actions">
          <button
            className={"btn " + (t.myVote === 1 ? "" : "ghost")}
            disabled={busy}
            onClick={() => vote(1)}
          >
            ▲ Upvote ({t.up})
          </button>

          <button
            className={"btn " + (t.myVote === -1 ? "" : "ghost")}
            disabled={busy}
            onClick={() => vote(-1)}
          >
            ▼ Downvote ({t.down})
          </button>
        </div>
      </section>

      <section className="panel">
        <span className="eyebrow">STUDENT FEEDBACK</span>
        <h2>Write a review</h2>

        <label>Your rating</label>

        <div className="pick profile-stars">
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              type="button"
              disabled={busy}
              className={n <= stars ? "on" : ""}
              onClick={() => setStars(n)}
              aria-label={`${n} stars`}
            >
              ★
            </button>
          ))}
        </div>

        <textarea
          value={reviewText}
          onChange={e => setReviewText(e.target.value)}
          maxLength={500}
          disabled={busy}
          placeholder="Share your honest experience with this teacher..."
        />

        <button
          className="btn"
          disabled={busy}
          onClick={submitReview}
          style={{ marginTop: 12 }}
        >
          Publish Review
        </button>

        {message && <p className="note" role="status">{message}</p>}
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COMMUNITY VOICES</span>
            <h2>Student reviews</h2>
          </div>
          <span>{reviews?.length ?? 0} reviews</span>
        </div>

        {reviewsLoading ? (
          <p className="note">Loading reviews...</p>
        ) : reviewsError ? (
          <p className="note" role="alert">Could not load reviews. <button className="link" onClick={() => void loadReviews()}>Retry</button></p>
        ) : !reviews || reviews.length === 0 ? (
          <p className="note">No reviews yet. Be the first!</p>
        ) : reviews.map(r => (
          <article className="rv" key={r.id}>
            <div className="review-top">
              <strong>{r.name}</strong>
              <span className="stars">
                {"★".repeat(r.stars)}{"☆".repeat(5-r.stars)}
              </span>
            </div>

            <p>{r.text}</p>

            {r.mine && (
              <button className="link dng" onClick={deleteReview} disabled={busy}>
                Delete my review
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
