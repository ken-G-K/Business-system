"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not sign in.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mark">◈</div>
        <div className="login-title">BUSINESS REPORTING SYSTEM</div>
        <div className="login-sub">Sign in with your username and password</div>
        <input
          className="login-input"
          placeholder="Username"
          autoFocus
          value={username}
          onChange={(e) => { setUsername(e.target.value); setError(""); }}
        />
        <input
          className="login-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(""); }}
        />
        {error && <div className="form-error" style={{ width: "100%" }}>{error}</div>}
        <button className="btn-primary login-btn" type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
        <Link href="/forgot-password" style={{ marginTop: 14, fontSize: 12.5, color: "var(--muted)" }}>Forgot password?</Link>
      </form>
    </div>
  );
}
