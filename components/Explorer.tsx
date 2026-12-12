
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

import TeacherCard from "./TeacherCard";
import { SUBJECTS, EXAMS, INSTITUTES } from "@/lib/consts";
import type { T } from "@/lib/types";

export default function Explorer() {
  const { status, data } = useSession();
  const role = (data?.user as { role?: string } | undefined)?.role;
  const router = useRouter();

  const [f, setF] = useState({
    subject: "",
    exam: "",
    institute: "",
    sort: "top",
    q: "",
  });

  const [list, setList] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [add, setAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const subject = new URLSearchParams(window.location.search).get("subject");
    if (subject && (SUBJECTS as readonly string[]).includes(subject)) {
      setF((current) => ({ ...current, subject }));
    }
  }, []);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    const p = new URLSearchParams();

    Object.entries(f).forEach(([key, value]) => {
      if (value) p.set(key, value);
    });

    try {
      const r = await fetch("/api/teachers?" + p.toString());
      if (!r.ok) throw new Error("Failed to fetch teachers");

      const data = await r.json();
      if (id === requestId.current) {
        setList(data);
        setErr("");
      }
    } catch {
      if (id === requestId.current) {
        setErr("Could not load data. Please check your internet and database connection.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [f]);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 250);

    return () => clearTimeout(timer);
  }, [load, status]);

  async function vote(id: string, cur: number, v: 1 | -1) {
    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    try {
      const r = await fetch(`/api/teachers/${id}/vote`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          value: cur === v ? 0 : v,
        }),
      });

      const d = await r.json();

      if (!r.ok) {
        setErr(d.error || "Vote failed");
        return;
      }

      setErr("");

      setList((current) =>
        current.map((t) =>
          t._id === id
            ? {
                ...t,
                up: d.up,
                down: d.down,
                score: d.score,
                total: d.up + d.down,
                myVote: d.myVote,
              }
            : t
        )
      );
    } catch {
      setErr("Unable to submit your vote. Please try again.");
    }
  }

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;

    if (status !== "authenticated") {
      router.push("/login");
      return;
    }

    setSubmitting(true);
    setErr("");

    try {
      const fd = Object.fromEntries(
        new FormData(form)
      );

      const r = await fetch("/api/teachers", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(fd),
      });

      const d = await r.json();

      if (!r.ok) {
        setErr(d.error || "Registration failed");
        return;
      }

      setAdd(false);
      form.reset();

      await load();
    } catch {
      setErr("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function updateFilter(key: string, value: string) {
    setF((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <section id="explore" className="explorer">

      {/* Explorer heading */}
      <div className="explorer-header">
        <div>
          <span className="eyebrow">DISCOVER YOUR MENTOR</span>
          <h2>Explore teachers</h2>
          <p>Find and compare teachers across India's leading institutes.</p>
        </div>

        {role === "admin" && <button className="btn" type="button" onClick={() => setAdd((value) => !value)}>{add ? "Close form" : "+ Add teacher"}</button>}
      </div>

      {/* Filters */}
      <div className="explorer-toolbar">

        <div className="chips" role="group" aria-label="Filter by subject">
          {["", ...SUBJECTS].map((subject) => (
            <button
              key={subject}
              type="button"
              className="chip"
              aria-pressed={f.subject === subject}
              onClick={() => updateFilter("subject", subject)}
            >
              {subject || "All subjects"}
            </button>
          ))}
        </div>

        <div className="filters">

          <input
            className="full"
            type="search"
            placeholder="Search by teacher or institute name..."
            aria-label="Search teachers"
            value={f.q}
            onChange={(e) => updateFilter("q", e.target.value)}
          />

          <select
            aria-label="Filter by exam"
            value={f.exam}
            onChange={(e) => updateFilter("exam", e.target.value)}
          >
            <option value="">All exams</option>
            {EXAMS.map((exam) => (
              <option key={exam} value={exam}>
                {exam}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by institute"
            value={f.institute}
            onChange={(e) => updateFilter("institute", e.target.value)}
          >
            <option value="">All institutes</option>
            {INSTITUTES.map((institute) => (
              <option key={institute} value={institute}>
                {institute}
              </option>
            ))}
          </select>

          <select
            className="full"
            aria-label="Sort teachers"
            value={f.sort}
            onChange={(e) => updateFilter("sort", e.target.value)}
          >
            <option value="top">Top rated</option>
            <option value="votes">Most votes</option>
            <option value="stars">Star rating</option>
            <option value="new">Newest first</option>
          </select>

        </div>
      </div>

      {/* Registration form */}
      {add && (
        <form className="panel" onSubmit={create}>
          <div className="section-heading">
            <div>
              <span className="eyebrow">COMMUNITY CONTRIBUTION</span>
              <h2>Register a teacher</h2>
            </div>
          </div>

          <p className="note">
            Admin-only: add a teacher profile to the public directory.
          </p>

          <div className="grid2">

            <div className="full">
              <label htmlFor="teacher-name">Teacher name</label>
              <input
                id="teacher-name"
                name="name"
                placeholder="Enter teacher's full name"
                required
                minLength={2}
                maxLength={60}
              />
            </div>

            <div>
              <label htmlFor="teacher-subject">Subject</label>
              <select
                id="teacher-subject"
                name="subject"
                required
                defaultValue={SUBJECTS[0]}
              >
                {SUBJECTS.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="teacher-exam">Exam</label>
              <select
                id="teacher-exam"
                name="exam"
                required
                defaultValue={EXAMS[0]}
              >
                {EXAMS.map((exam) => (
                  <option key={exam} value={exam}>
                    {exam}
                  </option>
                ))}
              </select>
            </div>

            <div className="full">
              <label htmlFor="teacher-institute">
                Institute / Channel
              </label>
              <input
                id="teacher-institute"
                name="institute"
                list="institute-options"
                placeholder="Enter institute or channel name"
                required
                maxLength={40}
              />

              <datalist id="institute-options">
                {INSTITUTES.map((institute) => (
                  <option key={institute} value={institute} />
                ))}
              </datalist>
            </div>

            <div className="full">
              <label htmlFor="teacher-bio">
                Short introduction (optional)
              </label>
              <textarea
                id="teacher-bio"
                name="bio"
                maxLength={200}
                placeholder="Teaching style, experience or strengths..."
              />
            </div>

          </div>

          <div className="form-actions">
            <button
              className="btn"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Registering..." : "Register teacher"}
            </button>

            <button
              className="btn ghost"
              type="button"
              onClick={() => setAdd(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Error message */}
      {err && (
        <div className="err" role="alert">
          {err}
        </div>
      )}

      {/* Teacher results */}
      <div className="teacher-list" aria-live="polite">

        {loading ? (
          <div className="empty">
            <p>Loading teachers...</p>
          </div>
        ) : list.length > 0 ? (
          list.map((teacher) => (
            <TeacherCard
              key={teacher._id}
              t={teacher}
              onVote={vote}
              onRefresh={load}
            />
          ))
        ) : (
          <div className="empty empty-search-state">
            <img className="empty-search-illustration" src="https://i.ibb.co/Mkbp96Gh/IMG-e943d12e-4755-4e55-8dd9-2fd239260e60.jpg" alt="No search results illustration" />
            <h3>No teachers found</h3>
            <p>
              Try changing your filters or register the first teacher
              in this category.
            </p>
            <button
              className="btn"
              type="button"
              onClick={() => {
                setF({
                  subject: "",
                  exam: "",
                  institute: "",
                  sort: "top",
                  q: "",
                });
              }}
            >
              Clear filters
            </button>
          </div>
        )}

      </div>

    </section>
  );
}
