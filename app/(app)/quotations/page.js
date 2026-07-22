"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, fmt, fmtDate, todayISO, RequirePermission } from "../../../components/UI";

function blankItem() { return { productId: "", qty: 1, unitPrice: 0 }; }
function blankForm(branchId) {
  return { date: todayISO(), branchId: branchId || "", customerId: "", customerPhone: "", notes: "", items: [blankItem()] };
}

function QuotationsInner() {
  const { products, branches, customers, quotations, addQuotation, editQuotation, updateQuotationStatus, deleteQuotation, approveQuotation } = useData();
  const [editingId, setEditingId] = useState(null); // null = creating new
  const [form, setForm] = useState(blankForm(branches[0]?.id));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const productMap = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const branchMap = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, b])), [branches]);
  const customerMap = useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers]);

  function updateItem(i, patch) {
    setForm((f) => ({
      ...f,
      items: f.items.map((row, idx) => {
        if (idx !== i) return row;
        const next = { ...row, ...patch };
        if (patch.productId) next.unitPrice = productMap[patch.productId]?.sellingPrice || 0;
        return next;
      }),
    }));
  }
  function addRow() { setForm((f) => ({ ...f, items: [...f.items, blankItem()] })); }
  function removeRow(i) { setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) })); }

  function startEdit(q) {
    setEditingId(q.id);
    setForm({
      date: q.date, branchId: q.branchId || "", customerId: q.customerId || "", customerPhone: q.customerPhone || "",
      notes: q.notes || "", items: (q.items || []).map((it) => ({ productId: it.productId, qty: it.qty, unitPrice: it.unitPrice })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function cancelEdit() {
    setEditingId(null);
    setForm(blankForm(branches[0]?.id));
    setError("");
  }

  const grandTotal = form.items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.branchId) return setError("Choose a branch.");
    if (form.items.some((it) => !it.productId || Number(it.qty) <= 0)) return setError("Every item needs a product and a valid quantity.");
    setSaving(true);
    try {
      if (editingId) {
        await editQuotation(editingId, form);
      } else {
        await addQuotation(form);
      }
      cancelEdit();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Quotations" sub="Draft, print and share a quote first — approving it turns it into a confirmed sale." />

      <Panel title={editingId ? "Edit Quotation" : "New Quotation"}>
        <form className="form-grid" onSubmit={submit}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Branch">
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Customer (optional)">
              <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                <option value="">Walk-in / unspecified</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="WhatsApp Number">
              <input type="text" placeholder="e.g. 2547XXXXXXXX" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
            </Field>
          </div>

          <div style={{ marginTop: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 12.5 }}>Items</span>
            <table className="data-table" style={{ marginTop: 6 }}>
              <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Line Total</th><th></th></tr></thead>
              <tbody>
                {form.items.map((item, i) => (
                  <tr key={i}>
                    <td>
                      <select value={item.productId} onChange={(e) => updateItem(i, { productId: e.target.value })}>
                        <option value="">Select product…</option>
                        {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </td>
                    <td><input type="number" min="1" style={{ width: 70 }} value={item.qty} onChange={(e) => updateItem(i, { qty: e.target.value })} /></td>
                    <td><input type="number" min="0" style={{ width: 100 }} value={item.unitPrice} onChange={(e) => updateItem(i, { unitPrice: e.target.value })} /></td>
                    <td className="num">{fmt(Number(item.qty || 0) * Number(item.unitPrice || 0))}</td>
                    <td>{form.items.length > 1 && <button type="button" className="icon-btn" onClick={() => removeRow(i)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={addRow}>+ Add Item</button>
          </div>

          <Field label="Notes"><input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="form-total">Grand Total: <strong>{fmt(grandTotal)}</strong></div>
          {error && <div className="form-error">{error}</div>}
          <div style={{ display: "flex", gap: 10 }}>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : editingId ? "Save Changes" : "Create Quotation"}</button>
            {editingId && <button type="button" className="icon-btn" onClick={cancelEdit}>Cancel Edit</button>}
          </div>
        </form>
      </Panel>

      <Panel title="All Quotations">
        {quotations.length === 0 ? <Empty text="No quotations yet." /> : (
          <div>
            {quotations.map((q) => (
              <QuotationCard
                key={q.id}
                q={q}
                productMap={productMap}
                branchMap={branchMap}
                customerMap={customerMap}
                onEdit={() => startEdit(q)}
                onReject={() => updateQuotationStatus(q.id, "Rejected")}
                onDelete={() => deleteQuotation(q.id)}
                onApprove={approveQuotation}
              />
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function QuotationCard({ q, productMap, branchMap, customerMap, onEdit, onReject, onDelete, onApprove }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const items = q.items || [];
  const total = items.reduce((s, it) => s + Number(it.qty) * Number(it.unitPrice), 0);
  const statusPillClass = q.status === "Approved" ? "pill-paid" : q.status === "Rejected" ? "pill-unpaid" : "pill-partial";

  async function handleApprove() {
    setError("");
    setBusy(true);
    try { await onApprove(q.id); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="user-card">
      <div className="user-card-head">
        <div>
          <div className="user-card-name">
            {branchMap[q.branchId]?.name || "—"} · {q.customerId ? customerMap[q.customerId]?.name : "Walk-in"}
            <span className={`pill ${statusPillClass}`} style={{ marginLeft: 8 }}>{q.status}</span>
          </div>
          <div className="user-card-meta">{fmtDate(q.date)} · {items.length} item(s) · Total {fmt(total)}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href={`/quote/${q.id}`} className="link-send">Print</Link>
          {q.status === "Approved" ? (
            <Link href={`/invoice/${q.invoiceId}`} className="link-send">View Sale</Link>
          ) : (
            <>
              <button className="icon-btn" onClick={onEdit}>Edit</button>
              <button className="icon-btn" onClick={handleApprove} disabled={busy}>{busy ? "Approving…" : "Approve"}</button>
              {q.status !== "Rejected" && <button className="icon-btn" onClick={onReject}>Reject</button>}
              <button className="icon-btn" onClick={onDelete}>Delete</button>
            </>
          )}
        </div>
      </div>
      {error && <div className="form-error" style={{ marginTop: 8 }}>{error}</div>}
      <table className="mini-table" style={{ marginTop: 6 }}>
        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id}>
              <td>{productMap[it.productId]?.name || "—"}</td>
              <td className="num">{it.qty}</td>
              <td className="num">{fmt(it.unitPrice)}</td>
              <td className="num">{fmt(it.qty * it.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function QuotationsPage() {
  return <RequirePermission moduleId="quotations"><QuotationsInner /></RequirePermission>;
}
