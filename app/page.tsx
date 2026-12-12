"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import Explorer from "@/components/Explorer";

const subjects = [
  ["Physics", "Concepts, clarity and problem-solving", "01"],
  ["Organic Chemistry", "Build strong fundamentals", "02"],
  ["Botany", "Learn with precision", "03"],
  ["Mathematics", "Reasoning beyond formulas", "04"],
];

export default function Home() {\n  const { status } = useSession();\n  const isAuthenticated = status === "authenticated";
  return (
    <div className="network-page">
      <div className="network-grid">
        <aside className="network-sidebar" aria-label="Main navigation">
          <div className="sidebar-block">
            <span className="sidebar-label">YOUR SPACE</span>
            <Link className="side-link active" href="/"><span className="side-icon">⌂</span> Home</Link>
            <Link className="side-link" href="/#explore"><span className="side-icon">⌕</span> Discover teachers</Link>
            {isAuthenticated && <Link className="side-link" href="/account"><span className="side-icon">◉</span> My account</Link>}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-block">
            <span className="sidebar-label">QUICK ACCESS</span>
            <Link className="side-link" href="/#subjects"><span className="side-icon">▦</span> Browse subjects</Link>
            {!isAuthenticated && status === "unauthenticated" && <Link className="side-link" href="/register"><span className="side-icon">＋</span> Join SHIK-SHAK</Link>}
          </div>
          <div className="sidebar-note">
            <span className="sidebar-note-mark">S</span>
            <strong>Learning moves forward together.</strong>
            <p>A thoughtful community for students and educators.</p>
          </div>
        </aside>

        <div className="network-main">
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="eyebrow">THE LEARNING NETWORK</span>
              <h1>Better learning starts with the <em>right people.</em></h1>
              <p>Meet educators, explore teaching expertise and make informed decisions about your learning journey.</p>
              <div className="welcome-actions">
                <Link className="btn" href="#explore">Explore teachers <span aria-hidden="true">→</span></Link>
                {isAuthenticated ? <Link className="welcome-secondary" href="/account">Go to your account</Link> : status === "unauthenticated" ? <Link className="welcome-secondary" href="/register">Create your account</Link> : null}
              </div>
            </div>
            <div className="welcome-aside" aria-hidden="true">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="welcome-monogram">S<span>.</span></div>
              <span className="orbit-caption">LEARN · CONNECT · GROW</span>
            </div>
          </section>

          <section className="subject-section" id="subjects">
            <div className="section-topline">
              <div>
                <span className="eyebrow">START WITH A SUBJECT</span>
                <h2>Explore your interests</h2>
              </div>
              <span className="section-index">01 / DISCOVER</span>
            </div>
            <div className="subject-grid">
              {subjects.map(([name, desc, number]) => (
                <Link key={name} href={`/?subject=${encodeURIComponent(name)}#explore`} className="subject-card">
                  <span className="subject-number">{number}</span>
                  <span className="subject-card-title">{name}</span>
                  <span className="subject-card-desc">{desc}</span>
                  <span className="subject-arrow" aria-hidden="true">↗</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="directory-section" id="explore">
            <Explorer />
          </section>
        </div>

        <aside className="network-rail" aria-label="Community information">
          <section className="rail-card rail-welcome">
            <span className="rail-kicker">WELCOME TO SHIK-SHAK</span>
            <h2>Knowledge is better when it is shared.</h2>
            <p>A place to discover educators and learn from the experiences of other students.</p>
            {isAuthenticated ? <Link href="/account" className="rail-text-link">Visit your account <span aria-hidden="true">→</span></Link> : status === "unauthenticated" ? <Link href="/register" className="rail-text-link">Be part of the community <span aria-hidden="true">→</span></Link> : null}
          </section>

          <section className="rail-card">
            <div className="rail-heading">
              <h3>Built around trust</h3>
              <span className="trust-mark">✓</span>
            </div>
            <ul className="trust-list">
              <li><span>01</span><div><strong>Verified educators</strong><small>Look for the verification badge on eligible profiles.</small></div></li>
              <li><span>02</span><div><strong>Community feedback</strong><small>Explore student ratings and reviews.</small></div></li>
              <li><span>03</span><div><strong>Informed choices</strong><small>Compare profiles before choosing a mentor.</small></div></li>
            </ul>
          </section>

          <section className="rail-footer">
            <span>SHIK-SHAK</span>
            <p>Made for the people who teach and the people who learn.</p>
            {isAuthenticated ? <Link href="/account">My account</Link> : status === "unauthenticated" ? <><Link href="/login">Sign in</Link><span className="rail-dot">·</span><Link href="/register">Join us</Link></> : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
