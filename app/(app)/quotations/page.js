"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, fmt, fmtDate, todayISO, RequirePermission } from "../../../components/UI";

const PAYMENT_STATUSES = ["Paid", "Partly Paid", "Not Paid"];

function blankItem() { return { productId: "", qty: 1, unitPrice: 0 }; }

function QuotationsInner() {
  const { products, branches, customers, quotations, addQuotation, updateQuotationStatus, deleteQuotation, approveQuotation } = useData();
  const [date, setDate] = useState(todayISO());
  const [branchId, setBranchId] = useState(branches[0]?.id || "");
  const [customerId, setCustomerId] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([blankItem()]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const productMap = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const branchMap = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, b])), [branches]);
  const customerMap = useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers]);

  function updateItem(i, patch) {
    setItems((rows) => rows.map((row, idx) => {
      if (idx !== i) return row;
      const next = { ...row, ...patch };
      if (patch.productId) next.unitPrice = productMap[patch.productId]?.sellingPrice || 0;
      return next;
    }));
  }
  function addRow() { setItems((rows) => [...rows, blankItem()]); }
  function removeRow(i) { setItems((rows) => rows.filter((_, idx) => idx !== i)); }

  const grandTotal = items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0), 0);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!branchId) return setError("Choose a branch.");
    if (items.some((it) => !it.productId || Number(it.qty) <= 0)) return setError("Every item needs a product and a valid quantity.");
    setSaving(true);
    try {
      await addQuotation({ date, branchId, customerId: customerId || null, customerPhone, notes, items });
      setItems([blankItem()]);
      setCustomerId(""); setCustomerPhone(""); setNotes("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Quotations" sub="Send a quote first — approving it turns it into a real sale and generates an invoice." />

      <Panel title="New Quotation">
        <form className="form-grid" onSubmit={submit}>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Branch">
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Customer (optional)">
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Walk-in / unspecified</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="WhatsApp Number">
              <input type="text" placeholder="e.g. 2547XXXXXXXX" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            </Field>
          </div>

          <div style={{ marginTop: 8 }}>
            <span style={{ fontWeight: 600, fontSize: 12.5 }}>Items</span>
            <table className="data-table" style={{ marginTop: 6 }}>
              <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Line Total</th><th></th></tr></thead>
              <tbody>
                {items.map((item, i) => (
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
                    <td>{items.length > 1 && <button type="button" className="icon-btn" onClick={() => removeRow(i)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={addRow}>+ Add Item</button>
          </div>

          <Field label="Notes"><input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="form-total">Grand Total: <strong>{fmt(grandTotal)}</strong></div>
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Creating…" : "Create Quotation"}</button>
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

function QuotationCard({ q, productMap, branchMap, customerMap, onReject, onDelete, onApprove }) {
  const [approving, setApproving] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [amountPaid, setAmountPaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const total = q.items.reduce((s, it) => s + Number(it.qty) * Number(it.unitPrice), 0);

  async function confirmApprove() {
    setError("");
    setBusy(true);
    try {
      await onApprove(q.id, { paymentStatus, amountPaid: Number(amountPaid || 0) });
      setApproving(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const statusPillClass = q.status === "Approved" ? "pill-paid" : q.status === "Rejected" ? "pill-unpaid" : "pill-partial";

  return (
    <div className="user-card">
      <div className="user-card-head">
        <div>
          <div className="user-card-name">
            {branchMap[q.branchId]?.name || "—"} · {q.customerId ? customerMap[q.customerId]?.name : "Walk-in"}
            <span className={`pill ${statusPillClass}`} style={{ marginLeft: 8 }}>{q.status}</span>
          </div>
          <div className="user-card-meta">{fmtDate(q.date)} · {q.items.length} item(s) · Total {fmt(total)}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {q.status === "Approved" ? (
            <Link href={`/invoice/${q.invoiceId}`} className="link-send">View Invoice</Link>
          ) : q.status !== "Rejected" ? (
            <>
              <button className="icon-btn" onClick={() => setApproving((v) => !v)}>{approving ? "Cancel" : "Approve"}</button>
              <button className="icon-btn" onClick={onReject}>Reject</button>
              <button className="icon-btn" onClick={onDelete}>Delete</button>
            </>
          ) : (
            <button className="icon-btn" onClick={onDelete}>Delete</button>
          )}
        </div>
      </div>

      <table className="mini-table" style={{ marginTop: 6 }}>
        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
        <tbody>
          {q.items.map((it) => (
            <tr key={it.id}>
              <td>{productMap[it.productId]?.name || "—"}</td>
              <td className="num">{it.qty}</td>
              <td className="num">{fmt(it.unitPrice)}</td>
              <td className="num">{fmt(it.qty * it.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {approving && (
        <div style={{ marginTop: 12, borderTop: "1px dashed var(--line)", paddingTop: 12 }}>
          <div className="form-grid" style={{ maxWidth: 340 }}>
            <Field label="Payment Status">
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            {paymentStatus === "Partly Paid" && (
              <Field label={`Amount Paid (of ${fmt(total)})`}>
                <input type="number" min="0" max={total} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} />
              </Field>
            )}
            {error && <div className="form-error">{error}</div>}
            <button className="btn-primary" onClick={confirmApprove} disabled={busy}>{busy ? "Approving…" : "Confirm Approval"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuotationsPage() {
  return <RequirePermission moduleId="quotations"><QuotationsInner /></RequirePermission>;
}
