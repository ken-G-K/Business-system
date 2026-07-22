"use client";
import { useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty } from "../../../components/UI";
import { MODULES } from "../../../lib/permissions";

const SECTION_ORDER = ["Overview", "Transactions", "Inventory", "Receivables & Payables", "Analysis", "Setup"];

function UsersInner() {
  const { users, branches, addUser, updateUser, deleteUser, user: me } = useData();
  const blank = { name: "", username: "", email: "", password: "", isAdmin: false, permissions: [], branchId: "" };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function togglePerm(id) {
    setForm((f) => ({
      ...f,
      permissions: f.permissions.includes(id) ? f.permissions.filter((p) => p !== id) : [...f.permissions, id],
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.name || !form.username || !form.password) return setError("Name, username and password are required.");
    setSaving(true);
    try {
      await addUser(form);
      setForm(blank);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Staff & Permissions" sub="Create individual logins and choose exactly what each person can see." />
      <div className="two-col align-top">
        <Panel title="Add Staff Login">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Full Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Username"><input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></Field>
            <Field label={'Email (needed for their "Forgot password" to work)'}><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Password"><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Field label="Branch (optional)">
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                <option value="">—</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <label className="checkbox-row">
              <input type="checkbox" checked={form.isAdmin} onChange={(e) => setForm({ ...form, isAdmin: e.target.checked })} />
              <span>Admin (sees everything, manages staff)</span>
            </label>

            {!form.isAdmin && (
              <div className="checkbox-grid">
                {SECTION_ORDER.map((section) => (
                  <div key={section}>
                    <div className="checkbox-section">{section}</div>
                    {MODULES.filter((m) => m.section === section).map((m) => (
                      <label key={m.id} className="checkbox-row">
                        <input type="checkbox" checked={form.permissions.includes(m.id)} onChange={() => togglePerm(m.id)} />
                        <span>{m.label}</span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Creating…" : "Create Login"}</button>
          </form>
        </Panel>

        <Panel title="All Staff">
          {users.length === 0 ? <Empty text="No staff accounts yet." /> : (
            <div>
              {users.map((u) => (
                <UserCard key={u.id} u={u} isSelf={u.id === me.id} onUpdate={updateUser} onDelete={deleteUser} />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function UserCard({ u, isSelf, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [permissions, setPermissions] = useState(u.permissions || []);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  function togglePerm(id) {
    setPermissions((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);
  }

  async function save() {
    setSaving(true);
    try {
      const payload = { permissions };
      if (newPassword) payload.password = newPassword;
      await onUpdate(u.id, payload);
      setNewPassword("");
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="user-card">
      <div className="user-card-head">
        <div>
          <div className="user-card-name">{u.name} {u.isAdmin && <span className="pill pill-admin">Admin</span>}</div>
          <div className="user-card-meta">@{u.username}{u.email ? ` · ${u.email}` : " · no email set"}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="icon-btn" onClick={() => setEditing((e) => !e)}>{editing ? "Close" : "Edit"}</button>
          {!isSelf && <button className="icon-btn" onClick={() => onDelete(u.id)}>Remove</button>}
        </div>
      </div>
      {!editing && !u.isAdmin && (
        <div className="user-card-meta">
          Access: {u.permissions?.length ? u.permissions.map((p) => MODULES.find((m) => m.id === p)?.label).join(", ") : "None yet"}
        </div>
      )}
      {editing && (
        <div>
          {!u.isAdmin && (
            <div className="checkbox-grid">
              {SECTION_ORDER.map((section) => (
                <div key={section}>
                  <div className="checkbox-section">{section}</div>
                  {MODULES.filter((m) => m.section === section).map((m) => (
                    <label key={m.id} className="checkbox-row">
                      <input type="checkbox" checked={permissions.includes(m.id)} onChange={() => togglePerm(m.id)} />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}
          <Field label="Reset Password (leave blank to keep current)">
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <button className="btn-primary" style={{ marginTop: 10 }} onClick={save} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
        </div>
      )}
    </div>
  );
}

export default function UsersPage() {
  const { user } = useData();
  if (!user.isAdmin) {
    return (
      <div>
        <PageHeader title="Not available" sub="Only admins can manage staff and permissions." />
      </div>
    );
  }
  return <UsersInner />;
}
