"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!token) return setError("This link is missing its reset token — request a new one.");
    if (password.length < 4) return setError("Password must be at least 4 characters.");
    if (password !== confirm) return setError("Passwords don't match.");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not reset password.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 2000);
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
        <div className="login-title">SET NEW PASSWORD</div>
        <div className="login-sub">Choose a new password for your account.</div>

        {done ? (
          <div className="form-error" style={{ width: "100%", background: "#E4F2ED", color: "#1F6650" }}>
            Password updated. Redirecting you to sign in…
          </div>
        ) : (
          <>
            <input
              className="login-input"
              type="password"
              placeholder="New password"
              autoFocus
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
            />
            <input
              className="login-input"
              type="password"
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(""); }}
            />
            {error && <div className="form-error" style={{ width: "100%" }}>{error}</div>}
            <button className="btn-primary login-btn" type="submit" disabled={loading}>
              {loading ? "Saving…" : "Set New Password"}
            </button>
          </>
        )}

        <Link href="/login" style={{ marginTop: 14, fontSize: 12.5, color: "var(--muted)" }}>← Back to sign in</Link>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="login-shell" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
