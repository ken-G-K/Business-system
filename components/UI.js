"use client";
import { canAccess } from "../lib/permissions";
import { useData } from "./DataContext";

export const CURRENCY = "KSh";
export const fmt = (n) => `${CURRENCY} ${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

// Postgres "date" columns can arrive as either a Date object or a string
// depending on the driver. dateKey() normalizes either into a plain
// "YYYY-MM-DD" string using UTC (since a DB date has no time zone of its
// own, treating it as UTC midnight avoids off-by-one shifts near midnight).
export function dateKey(d) {
  if (!d) return "";
  const dt = d instanceof Date ? d : new Date(d);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export const monthKey = (d) => dateKey(d).slice(0, 7);

export const fmtDate = (d) => {
  const key = dateKey(d);
  if (!key) return "-";
  const dt = new Date(`${key}T00:00:00Z`);
  return dt.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};
export const monthLabel = (d) => {
  const key = monthKey(d);
  if (!key) return "-";
  const dt = new Date(`${key}-01T00:00:00Z`);
  return dt.toLocaleDateString(undefined, { month: "short", year: "2-digit", timeZone: "UTC" });
};
export const daysSince = (d) => {
  const key = dateKey(d);
  if (!key) return 0;
  const then = new Date(`${key}T00:00:00Z`).getTime();
  return Math.floor((Date.now() - then) / 86400000);
};
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const digitsOnly = (s) => (s || "").replace(/[^\d]/g, "");

// Returns the Monday..Sunday date-key range containing the given date.
export function weekRange(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const dow = d.getUTCDay(); // 0 = Sunday
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() + diffToMonday);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setUTCDate(monday.getUTCDate() + i);
    days.push(dateKey(day));
  }
  return days;
}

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

export function PageHeader({ title, sub, actions }) {
  return (
    <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {actions && <div className="no-print" style={{ flexShrink: 0 }}>{actions}</div>}
    </div>
  );
}

export function PrintButton({ label = "Print / Save as PDF" }) {
  return <button type="button" className="btn-primary" onClick={() => window.print()}>{label}</button>;
}

export function Panel({ title, children, className = "" }) {
  return (
    <div className={`panel ${className}`}>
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
