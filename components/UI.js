"use client";
import { canAccess } from "../lib/permissions";
import { useData } from "./DataContext";

export const CURRENCY = "KSh";
export const fmt = (n) => `${CURRENCY} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
export const fmtDate = (d) => {
  if (!d) return "-";
  const dt = new Date(d);
  return dt.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
};
export const monthLabel = (d) => new Date(d).toLocaleDateString(undefined, { month: "short", year: "2-digit" });
export const daysSince = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const digitsOnly = (s) => (s || "").replace(/[^\d]/g, "");

export function RequirePermission({ moduleId, children }) {
  const { user } = useData();
  if (!canAccess(user, moduleId)) {
    return (
      <div>
        <PageHeader title="Not available" sub="You don't have access to this page." />
        <div className="denied">Ask your admin to grant you access under Staff &amp; Permissions if you need this.</div>
      </div>
    );
  }
  return children;
}

export function PageHeader({ title, sub }) {
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  );
}

export function Panel({ title, children }) {
  return (
    <div className="panel">
      <div className="panel-title">{title}</div>
      <div className="panel-body">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, tone = "ink" }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value tone-${tone}`}>{value}</div>
    </div>
  );
}

export function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function StatusPill({ status }) {
  const cls = status === "Paid" ? "pill pill-paid" : status === "Partly Paid" ? "pill pill-partial" : "pill pill-unpaid";
  return <span className={cls}>{status}</span>;
}
