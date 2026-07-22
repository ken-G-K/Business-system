"use client";
import { useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, fmt, fmtDate, todayISO, RequirePermission } from "../../../components/UI";

const CATEGORIES = ["Rent", "Utilities", "Transport", "Salaries", "Supplies", "Marketing", "Other"];

function ExpensesInner() {
  const { branches, expenses, addExpense } = useData();
  const blank = { date: todayISO(), branchId: branches[0]?.id || "", category: CATEGORIES[0], amount: "", notes: "" };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!Number(form.amount) || Number(form.amount) <= 0) return setError("Enter a valid amount.");
    setSaving(true);
    try {
      await addExpense({ ...form, amount: Number(form.amount) });
      setForm({ ...blank, date: form.date, branchId: form.branchId });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Expenses" sub="Operating costs, logged per branch." />
      <div className="two-col align-top">
        <Panel title="New Expense">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Branch">
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Amount"><input type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Notes"><input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Record Expense"}</button>
          </form>
        </Panel>
        <Panel title="Recent Expenses">
          {expenses.length === 0 ? <Empty text="No expenses yet." /> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Branch</th><th>Category</th><th>Amount</th><th>Notes</th></tr></thead>
              <tbody>
                {expenses.slice(0, 15).map((e) => (
                  <tr key={e.id}>
                    <td>{fmtDate(e.date)}</td>
                    <td>{branches.find((b) => b.id === e.branchId)?.name || "—"}</td>
                    <td>{e.category}</td>
                    <td className="num">{fmt(e.amount)}</td>
                    <td className="muted">{e.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default function ExpensesPage() {
  return <RequirePermission moduleId="expenses"><ExpensesInner /></RequirePermission>;
}
