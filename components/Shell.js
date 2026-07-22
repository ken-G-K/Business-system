"use client";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { MODULES, canAccess } from "../lib/permissions";
import { useData } from "./DataContext";

const SECTION_ORDER = ["Overview", "Transactions", "Inventory", "Receivables & Payables", "Analysis", "Setup"];

export default function Shell({ children }) {
  const { user, config, toast, notify } = useData();
  const router = useRouter();
  const pathname = usePathname();

  const visibleModules = MODULES.filter((m) => canAccess(user, m.id));
  const sections = SECTION_ORDER.map((section) => ({
    section,
    items: visibleModules.filter((m) => m.section === section),
  })).filter((s) => s.items.length > 0);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="app-shell">
      {toast && (
        <div className="toast">
          <span>{toast}</span>
          <button onClick={() => notify("")}>×</button>
        </div>
      )}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">◈</div>
          <div>
            <div className="brand-name">{config?.businessName || "BUSINESS"}</div>
            <div className="brand-sub">Business Reporting System</div>
          </div>
        </div>
        <nav className="nav">
          {sections.map((group) => (
            <div key={group.section} className="nav-group">
              <div className="nav-section-label">{group.section}</div>
              {group.items.map((item) => (
                <Link
                  key={item.id}
                  href={`/${item.id}`}
                  className={`nav-item ${pathname === `/${item.id}` ? "active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          ))}
          {user.isAdmin && (
            <div className="nav-group">
              <div className="nav-section-label">Admin</div>
              <Link href="/users" className={`nav-item ${pathname === "/users" ? "active" : ""}`}>Staff & Permissions</Link>
            </div>
          )}
        </nav>
        <div className="nav-footer">
          <div className="nav-user">Signed in as <strong>{user.name}</strong>{user.isAdmin ? " (Admin)" : ""}</div>
          <Link href="/account" className={`nav-item ${pathname === "/account" ? "active" : ""}`} style={{ marginBottom: 4 }}>My Account</Link>
          <button className="nav-logout" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="main">
        <div className="print-letterhead">
          {config?.businessName || "Business"} — Report generated {new Date().toLocaleString()}
        </div>
        {children}
      </main>
    </div>
  );
}
