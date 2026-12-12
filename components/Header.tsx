"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function Header() {
  const { data, status } = useSession();
  function theme() {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
  }
  const role = (data?.user as { role?: string } | undefined)?.role;

  return (
    <header className="top ss-top">
      <div className="top-in ss-top-in">
        <Link href="/" className="brand ss-brand" aria-label="SHIK-SHAK home">
          <span className="mark ss-mark">S<span>.</span></span>
          <span className="brand-word">SHIK-SHAK<small>THE LEARNING NETWORK</small></span>
        </Link>
        <nav className="nav ss-nav" aria-label="Primary navigation">
          <div className="nav-links ss-nav-links">
            <Link href="/">Home</Link><Link href="/#explore">Discover</Link><Link href="/#subjects">Subjects</Link>
            {status === "authenticated" && <Link href="/account">My space</Link>}
            {status === "authenticated" && role === "admin" && <Link href="/admin">Admin</Link>}
          </div>
          <button className="theme-toggle ss-theme" onClick={theme} aria-label="Toggle dark mode" title="Toggle theme">◐</button>
          {status === "authenticated" ? (
            <div className="header-account ss-header-account"><span className="who">{data?.user?.name}<small>{role === "admin" ? "Administrator" : role === "teacher" ? "Educator" : "Student"}</small></span><button className="ss-signout" onClick={() => signOut({ callbackUrl: "/" })}>Sign out ↗</button></div>
          ) : status === "unauthenticated" ? (
            <div className="header-actions ss-header-actions"><Link className="header-login" href="/login">Sign in</Link><Link className="ss-nav-join" href="/register">Join the network <span>↗</span></Link></div>
          ) : <span className="header-loading" aria-label="Loading account" />}
        </nav>
      </div>
    </header>
  );
}
