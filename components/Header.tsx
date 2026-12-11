
"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function Header() {
  const { data, status } = useSession();

  function theme() {
    const d = document.documentElement;
    const dark = d.dataset.theme
      ? d.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;

    const next = dark ? "light" : "dark";
    d.dataset.theme = next;

    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <header className="top">
      <div className="top-in">
        <Link href="/" className="brand">
          <span className="mark">S</span>
          <span>SHIK-SHAK</span>
        </Link>

        <nav className="nav">
          <div className="nav-links">
            <Link href="/">Explore</Link>
            <Link href="/leaderboard">Leaderboard</Link>
            <Link href="/compare">Compare</Link>
          </div>

          <button
            className="btn ghost sm"
            onClick={theme}
            aria-label="Toggle dark mode"
            title="Toggle theme"
          >
            ◐
          </button>

          {status === "authenticated" && (
            <>
              <span className="who">{data?.user?.name}</span>
              <button
                className="btn ghost sm"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                Logout
              </button>
            </>
          )}

          {status === "unauthenticated" && (
            <>
              <Link className="btn ghost sm" href="/login">
                Login
              </Link>
              <Link className="btn sm" href="/register">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
