"use client";

import { useState } from "react";

const REASONS = [
  ["fake_profile", "Fake teacher profile"],
  ["incorrect_information", "Incorrect information or qualifications"],
  ["fake_review", "Fake or misleading review"],
  ["inappropriate_content", "Inappropriate content"],
  ["impersonation", "Impersonation"],
  ["harassment", "Harassment or abuse"],
  ["other", "Other"],
] as const;

export default function ReportButton({ targetType, targetId, teacherId }: {
  targetType: "teacher" | "review";
  targetId: string;
  teacherId: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(targetType === "review" ? "fake_review" : "fake_profile");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetType, targetId, teacherId, reason, details }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!response.ok) {
        setMessage(data.error || "Report could not be submitted.");
        return;
      }
      setMessage("Report submitted. Our team will review it.");
      setOpen(false);
      setDetails("");
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span style={{ display: "inline-flex", flexDirection: "column", gap: 8 }}>
      <button type="button" className="link dng" onClick={() => setOpen(v => !v)} aria-expanded={open}>
        Report
      </button>
      {open && (
        <span style={{ display: "grid", gap: 8, padding: 12, border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface-2)" }}>
          <label>
            Reason
            <select value={reason} onChange={e => setReason(e.target.value)} style={{ display: "block", width: "100%", marginTop: 5 }}>
              {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            Additional details (optional)
            <textarea value={details} onChange={e => setDetails(e.target.value)} maxLength={500} rows={3} placeholder="Tell the moderation team what happened..." style={{ display: "block", width: "100%", marginTop: 5 }} />
          </label>
          <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn sm" disabled={busy} onClick={() => void submit()}>{busy ? "Submitting..." : "Submit report"}</button>
            <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>Cancel</button>
          </span>
        </span>
      )}
      {message && <small role="status">{message}</small>}
    </span>
  );
}
