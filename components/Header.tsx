"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function Header() {
  const { data, status } = useSession();
  function theme() {
    const d = document.documentElement;
    const dark = d.dataset.theme ? d.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    d.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  }
  const role = (data?.user as { role?: string } | undefined)?.role;

  return (
    <header className="top">
      <div className="top-in">
        <Link href="/" className="brand" aria-label="SHIK-SHAK home">
          <span className="mark">S<span>.</span></span>
          <span className="brand-word">SHIK-SHAK<small>THE LEARNING NETWORK</small></span>
        </Link>
        <nav className="nav" aria-label="Primary navigation">
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/#explore">Discover</Link>
            {status === "authenticated" && <Link href="/account">My account</Link>}
            {status === "authenticated" && role === "admin" && <Link href="/admin">Admin</Link>}
          </div>
          <button className="theme-toggle" onClick={theme} aria-label="Toggle dark mode" title="Toggle theme">◐</button>
          {status === "authenticated" ? (
            <div className="header-account">
              <span className="who">{data?.user?.name}<small>{role === "admin" ? "Administrator" : role === "teacher" ? "Educator" : "Student"}</small></span>
              <button className="btn ghost sm" onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button>
            </div>
          ) : status === "unauthenticated" ? (
            <div className="header-actions">
              <Link className="header-login" href="/login">Sign in</Link>
              <Link className="btn sm" href="/register">Get started <span aria-hidden="true">→</span></Link>
            </div>
          ) : <span className="header-loading" aria-label="Loading account" />}
        </nav>
      </div>
    </header>
  );
}
