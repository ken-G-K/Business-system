"use client";
import { useMemo, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Field, StatCard, Empty, fmt, fmtDate, todayISO, RequirePermission } from "../../../components/UI";

function CapitalInner() {
  const { capitalEntries, addCapitalEntry, deleteCapitalEntry } = useData();
  const blank = { date: todayISO(), type: "contribution", amount: "", notes: "" };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const totals = useMemo(() => {
    const contributions = capitalEntries.filter((e) => e.type === "contribution").reduce((s, e) => s + Number(e.amount), 0);
    const drawings = capitalEntries.filter((e) => e.type === "drawing").reduce((s, e) => s + Number(e.amount), 0);
    return { contributions, drawings, net: contributions - drawings };
  }, [capitalEntries]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.amount || Number(form.amount) <= 0) return setError("Enter a valid amount.");
    setSaving(true);
    try {
      await addCapitalEntry({ ...form, amount: Number(form.amount) });
      setForm({ ...blank, date: form.date, type: form.type });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Capital & Drawings" sub="Money you've personally put into the business, or taken out of it." actions={<PrintButton />} />

      <div className="stat-grid">
        <StatCard label="Total Contributed" value={fmt(totals.contributions)} tone="accent" />
        <StatCard label="Total Drawings" value={fmt(totals.drawings)} tone="danger" />
        <StatCard label="Net Owner's Capital" value={fmt(totals.net)} />
      </div>

      <div className="two-col align-top">
        <Panel title="Record an Entry">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Type">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="contribution">Contribution — money put in</option>
                <option value="drawing">Drawing — money taken out</option>
              </select>
            </Field>
            <Field label="Amount"><input type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Notes"><input type="text" placeholder="e.g. Initial stock capital" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Record Entry"}</button>
          </form>
        </Panel>

        <Panel title="History">
          {capitalEntries.length === 0 ? <Empty text="No capital entries recorded yet." /> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                {capitalEntries.map((e) => (
                  <tr key={e.id}>
                    <td>{fmtDate(e.date)}</td>
                    <td>{e.type === "contribution" ? <span className="pill pill-paid">Contribution</span> : <span className="pill pill-unpaid">Drawing</span>}</td>
                    <td className="num">{fmt(e.amount)}</td>
                    <td className="muted">{e.notes}</td>
                    <td><button className="icon-btn" onClick={() => deleteCapitalEntry(e.id)}>Remove</button></td>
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

export default function CapitalPage() {
  return <RequirePermission moduleId="capital"><CapitalInner /></RequirePermission>;
}
