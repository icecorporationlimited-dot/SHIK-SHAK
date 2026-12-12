"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import Explorer from "@/components/Explorer";

const subjects = [
  { name: "Physics", note: "Understand the why, not just the formula", count: "01", symbol: "∿" },
  { name: "Organic Chemistry", note: "Build concepts that stay with you", count: "02", symbol: "⌬" },
  { name: "Botany", note: "Explore the science of living systems", count: "03", symbol: "✳" },
  { name: "Maths", note: "Think clearly. Solve confidently.", count: "04", symbol: "∑" },
];

export default function Home() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  return (
    <div className="ss-home">
      <section className="ss-hero">
        <div className="ss-hero-copy">
          <div className="ss-overline"><span className="ss-live-dot" /> THE PEOPLE BEHIND THE PROGRESS</div>
          <h1>Find the teacher.<br /><em>Find your way.</em></h1>
          <p className="ss-hero-intro">A better learning journey starts with people who know how to make things click. Discover educators, compare real experiences and find your learning community.</p>
          <div className="ss-hero-actions">
            <Link className="ss-button ss-button-light" href="#explore">Discover educators <span>↗</span></Link>
            {isAuthenticated ? <Link className="ss-quiet-link" href="/account">Open my space →</Link> : status === "unauthenticated" ? <Link className="ss-quiet-link" href="/register">Join SHIK-SHAK →</Link> : null}<Link className="ss-quiet-link" href="/add-teacher">+ Suggest a teacher</Link>
          </div>
          <div className="ss-hero-proof"><div className="ss-proof-avatars"><span>A</span><span>S</span><span>R</span></div><span>A community built around better learning</span></div>
        </div>
        <div className="ss-hero-art" aria-label="SHIK-SHAK learning community artwork">
          <div className="ss-art-orbit ss-art-orbit-one" /><div className="ss-art-orbit ss-art-orbit-two" />
          <div className="ss-art-stamp"><span>LEARN</span><b>✳</b><span>GROW</span></div>
          <div className="ss-art-card ss-art-card-main"><small>YOUR NEXT CHAPTER</small><strong>Curiosity<br />looks good<br /><i>on you.</i></strong><span>SHIK-SHAK / 2026</span></div>
          <div className="ss-art-card ss-art-card-note"><span className="ss-note-icon">↗</span><b>Good teachers<br />change everything.</b><small>START EXPLORING</small></div>
          <div className="ss-art-spark ss-spark-a">✳</div><div className="ss-art-spark ss-spark-b">✦</div>
        </div>
        <div className="ss-hero-index"><span>01</span><span>DISCOVER / CONNECT / GROW</span></div>
      </section>
      <section className="ss-marquee" aria-label="Platform values"><div>TEACHERS WHO INSPIRE <span>✳</span> STUDENTS WHO QUESTION <span>✳</span> LEARNING THAT LASTS <span>✳</span></div></section>
      <section className="ss-subjects" id="subjects">
        <div className="ss-section-heading"><div><span className="ss-kicker">A GOOD PLACE TO BEGIN</span><h2>Follow your <em>curiosity.</em></h2></div><p>Explore the subjects you love and meet educators who bring them to life.</p></div>
        <div className="ss-subject-grid">
          {subjects.map((subject) => <Link key={subject.name} href={"/?subject=" + encodeURIComponent(subject.name) + "#explore"} className="ss-subject-card">
            <span className="ss-subject-count">{subject.count} / SUBJECT</span><span className="ss-subject-symbol">{subject.symbol}</span><strong>{subject.name}</strong><span className="ss-subject-note">{subject.note}</span><span className="ss-subject-arrow">↗</span>
          </Link>)}
        </div>
      </section>
      <section className="ss-manifesto"><span className="ss-kicker">NOT JUST ANOTHER DIRECTORY</span><p>Because choosing a teacher is not a small decision. <em>It deserves a little more thought.</em></p><div className="ss-manifesto-points"><span><b>01</b> Real educator profiles</span><span><b>02</b> Student-led feedback</span><span><b>03</b> A community that learns</span></div></section>
      <section className="ss-discovery" id="explore">
        <div className="ss-discovery-top"><div><span className="ss-kicker">THE SHIK-SHAK DIRECTORY</span><h2>Meet your next <em>mentor.</em></h2><p>Search, compare and discover educators across subjects and institutes.</p></div><span className="ss-side-note">GOOD PEOPLE.<br />GOOD QUESTIONS.<br />BETTER LEARNING.</span></div>
        <Explorer />
      </section>
      <section className="ss-bottom-cta"><div><span className="ss-kicker">YOUR JOURNEY STARTS HERE</span><h2>There is a whole world<br />of learning <em>out there.</em></h2></div><div className="ss-cta-action">{isAuthenticated ? <Link className="ss-button ss-button-dark" href="/account">Go to my account ↗</Link> : status === "unauthenticated" ? <Link className="ss-button ss-button-dark" href="/register">Become part of it ↗</Link> : null}<span>SHIK-SHAK / THE LEARNING NETWORK</span></div></section>
    </div>
  );
}
