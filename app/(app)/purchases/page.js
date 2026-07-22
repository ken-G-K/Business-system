"use client";
import { useEffect, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, fmt, fmtDate, todayISO, RequirePermission } from "../../../components/UI";

function PurchasesInner() {
  const { products, suppliers, purchases, addPurchase } = useData();
  const blank = { date: todayISO(), supplierId: suppliers[0]?.id || "", productId: "", qty: 1, unitCost: 0, paid: true, amountPaid: 0 };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const total = Number(form.qty || 0) * Number(form.unitCost || 0);

  useEffect(() => {
    const p = products.find((x) => x.id === form.productId);
    if (p) setForm((f) => ({ ...f, unitCost: p.costPrice }));
  }, [form.productId]); // eslint-disable-line

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.productId) return setError("Choose a product.");
    if (!form.supplierId) return setError("Choose a supplier.");
    if (Number(form.qty) <= 0) return setError("Quantity must be greater than zero.");
    setSaving(true);
    try {
      await addPurchase({ ...form, qty: Number(form.qty), unitCost: Number(form.unitCost), amountPaid: Number(form.amountPaid) });
      setForm({ ...blank, date: form.date, supplierId: form.supplierId });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Purchases" sub="Stock is added automatically when a purchase is recorded." />
      <div className="two-col align-top">
        <Panel title="New Purchase">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Supplier">
              <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Product">
              <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                <option value="">Select product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Quantity"><input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></Field>
            <Field label="Unit Cost"><input type="number" min="0" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} /></Field>
            <Field label="Paid in full?">
              <select value={form.paid ? "yes" : "no"} onChange={(e) => setForm({ ...form, paid: e.target.value === "yes" })}>
                <option value="yes">Yes — paid in full</option>
                <option value="no">No — on credit</option>
              </select>
            </Field>
            {!form.paid && <Field label="Amount Paid Now"><input type="number" min="0" max={total} value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} /></Field>}
            <div className="form-total">Total: <strong>{fmt(total)}</strong></div>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Record Purchase"}</button>
          </form>
        </Panel>
        <Panel title="Recent Purchases">
          {purchases.length === 0 ? <Empty text="No purchases yet." /> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Product</th><th>Supplier</th><th>Qty</th><th>Total</th><th>Balance</th></tr></thead>
              <tbody>
                {purchases.slice(0, 15).map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.date)}</td>
                    <td>{products.find((x) => x.id === p.productId)?.name || "—"}</td>
                    <td>{suppliers.find((x) => x.id === p.supplierId)?.name || "—"}</td>
                    <td className="num">{p.qty}</td>
                    <td className="num">{fmt(p.total)}</td>
                    <td className={`num ${p.outstanding > 0 ? "danger" : ""}`}>{fmt(p.outstanding)}</td>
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

export default function PurchasesPage() {
  return <RequirePermission moduleId="purchases"><PurchasesInner /></RequirePermission>;
}
