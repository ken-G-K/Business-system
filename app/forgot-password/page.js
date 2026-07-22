"use client";
import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [value, setValue] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernameOrEmail: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      setSent(true);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mark">◈</div>
        <div className="login-title">RESET PASSWORD</div>
        <div className="login-sub">Enter your username or email and we'll send you a reset link.</div>

        {sent ? (
          <div className="form-error" style={{ width: "100%", background: "#E4F2ED", color: "#1F6650" }}>
            If that account exists, a reset link has been sent to its email address. Check your inbox (and spam folder).
          </div>
        ) : (
          <>
            <input
              className="login-input"
              placeholder="Username or email"
              autoFocus
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(""); }}
            />
            {error && <div className="form-error" style={{ width: "100%" }}>{error}</div>}
            <button className="btn-primary login-btn" type="submit" disabled={loading}>
              {loading ? "Sending…" : "Send Reset Link"}
            </button>
          </>
        )}

        <Link href="/login" style={{ marginTop: 14, fontSize: 12.5, color: "var(--muted)" }}>← Back to sign in</Link>
      </form>
    </div>
  );
}
