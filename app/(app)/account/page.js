"use client";
import { useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field } from "../../../components/UI";

export default function AccountPage() {
  const { user, notify } = useData();
  const [email, setEmail] = useState(user.email || "");
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState("");

  async function saveEmail(e) {
    e.preventDefault();
    setEmailError("");
    setEmailSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not save.");
      notify("Email updated.");
    } catch (err) {
      setEmailError(err.message);
    } finally {
      setEmailSaving(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwError("");
    setPwSaving(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not change password.");
      notify("Password changed.");
      setCurrentPassword(""); setNewPassword("");
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="My Account" sub="Your login details." />
      <div className="two-col align-top">
        <Panel title="Email (used for password resets)">
          <form className="form-grid" onSubmit={saveEmail}>
            <Field label="Email address"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
            {emailError && <div className="form-error">{emailError}</div>}
            <button type="submit" className="btn-primary" disabled={emailSaving}>{emailSaving ? "Saving…" : "Save Email"}</button>
          </form>
        </Panel>
        <Panel title="Change Password">
          <form className="form-grid" onSubmit={changePassword}>
            <Field label="Current Password"><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></Field>
            <Field label="New Password"><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Field>
            {pwError && <div className="form-error">{pwError}</div>}
            <button type="submit" className="btn-primary" disabled={pwSaving}>{pwSaving ? "Saving…" : "Change Password"}</button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
