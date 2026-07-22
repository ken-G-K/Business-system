"use client";
import { useEffect, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, StatusPill, Empty, fmt, fmtDate, todayISO, digitsOnly, RequirePermission } from "../../../components/UI";

const PAYMENT_STATUSES = ["Paid", "Partly Paid", "Not Paid"];

function SalesInner() {
  const { products, branches, customers, sales, addSale, markReceiptSent, user } = useData();
  const blank = {
    date: todayISO(), branchId: branches[0]?.id || "", productId: "", qty: 1, unitPrice: 0,
    paymentStatus: "Paid", amountPaid: 0, customerId: "", customerPhone: "", salespersonId: user.id, notes: "",
  };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  const product = products.find((p) => p.id === form.productId);
  const total = Number(form.qty || 0) * Number(form.unitPrice || 0);

  useEffect(() => {
    if (product) setForm((f) => ({ ...f, unitPrice: product.sellingPrice }));
  }, [form.productId]); // eslint-disable-line

  useEffect(() => {
    if (form.customerId) {
      const c = customers.find((x) => x.id === form.customerId);
      if (c?.phone) setForm((f) => ({ ...f, customerPhone: c.phone }));
    }
  }, [form.customerId]); // eslint-disable-line

  useEffect(() => {
    if (form.paymentStatus === "Paid") setForm((f) => ({ ...f, amountPaid: total }));
    if (form.paymentStatus === "Not Paid") setForm((f) => ({ ...f, amountPaid: 0 }));
  }, [form.paymentStatus, total]); // eslint-disable-line

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.productId) return setError("Choose a product.");
    if (!form.branchId) return setError("Choose a branch.");
    if (Number(form.qty) <= 0) return setError("Quantity must be greater than zero.");
    setSaving(true);
    try {
      const sale = await addSale({ ...form, qty: Number(form.qty), unitPrice: Number(form.unitPrice), amountPaid: Number(form.amountPaid) });
      setLastReceipt(sale);
      setForm({ ...blank, date: form.date, branchId: form.branchId, salespersonId: form.salespersonId });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function buildWaLink(sale) {
    const p = products.find((x) => x.id === sale.productId);
    const b = branches.find((x) => x.id === sale.branchId);
    const lines = [
      "Thank you for shopping with us!",
      `Branch: ${b?.name || "-"}`,
      `Date: ${fmtDate(sale.date)}`,
      `Item: ${sale.qty} x ${p?.name || "-"} @ ${fmt(sale.unitPrice)}`,
      `Total: ${fmt(sale.total)}`,
      `Paid: ${fmt(sale.amountPaid)}${sale.outstanding > 0 ? ` (Balance: ${fmt(sale.outstanding)})` : ""}`,
      `Status: ${sale.paymentStatus}`,
    ];
    return `https://wa.me/${digitsOnly(sale.customerPhone)}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  const recent = sales.slice(0, 15);

  return (
    <div>
      <PageHeader title="Sales" sub="Add one sale per transaction. Stock and reports update automatically." />
      <div className="two-col align-top">
        <Panel title="New Sale">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Branch">
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label="Product">
              <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
                <option value="">Select product…</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock)</option>)}
              </select>
            </Field>
            <Field label="Quantity"><input type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></Field>
            <Field label="Unit Price"><input type="number" min="0" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} /></Field>
            <Field label="Payment Status">
              <select value={form.paymentStatus} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })}>
                {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            {form.paymentStatus === "Partly Paid" && (
              <Field label="Amount Paid"><input type="number" min="0" max={total} value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} /></Field>
            )}
            <Field label="Customer (optional)">
              <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                <option value="">Walk-in customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="WhatsApp Number">
              <input type="text" placeholder="e.g. 2547XXXXXXXX" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
            </Field>
            <Field label="Notes"><input type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <div className="form-total">Total: <strong>{fmt(total)}</strong></div>
            {error && <div className="form-error">{error}</div>}
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Record Sale"}</button>
          </form>
        </Panel>

        <div>
          {lastReceipt && (
            <ReceiptSlip
              sale={lastReceipt}
              product={products.find((p) => p.id === lastReceipt.productId)}
              branch={branches.find((b) => b.id === lastReceipt.branchId)}
              waLink={buildWaLink(lastReceipt)}
              onSent={() => markReceiptSent(lastReceipt.id)}
            />
          )}
          <Panel title="Recent Sales">
            {recent.length === 0 ? <Empty text="No sales yet." /> : (
              <table className="data-table">
                <thead><tr><th>Date</th><th>Product</th><th>Qty</th><th>Total</th><th>Status</th><th>Receipt</th></tr></thead>
                <tbody>
                  {recent.map((s) => (
                    <tr key={s.id}>
                      <td>{fmtDate(s.date)}</td>
                      <td>{products.find((p) => p.id === s.productId)?.name || "—"}</td>
                      <td className="num">{s.qty}</td>
                      <td className="num">{fmt(s.total)}</td>
                      <td><StatusPill status={s.paymentStatus} /></td>
                      <td>
                        {s.customerPhone ? (
                          <a className="link-send" href={buildWaLink(s)} target="_blank" rel="noreferrer" onClick={() => markReceiptSent(s.id)}>
                            {s.receiptSent ? "Sent" : "Send"}
                          </a>
                        ) : <span className="muted">no phone</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function ReceiptSlip({ sale, product, branch, waLink, onSent }) {
  return (
    <div className="receipt-slip">
      <div className="receipt-head">RECEIPT</div>
      <div className="receipt-line">{branch?.name}</div>
      <div className="receipt-line muted">{fmtDate(sale.date)}</div>
      <div className="receipt-divider" />
      <div className="receipt-row"><span>{product?.name}</span><span>{fmt(sale.total)}</span></div>
      <div className="receipt-row muted"><span>{sale.qty} x {fmt(sale.unitPrice)}</span></div>
      <div className="receipt-divider" />
      <div className="receipt-row"><span>Paid</span><span>{fmt(sale.amountPaid)}</span></div>
      {sale.outstanding > 0 && <div className="receipt-row danger"><span>Balance</span><span>{fmt(sale.outstanding)}</span></div>}
      <div className="receipt-status"><StatusPill status={sale.paymentStatus} /></div>
      {sale.customerPhone ? (
        <a className="btn-whatsapp" href={waLink} target="_blank" rel="noreferrer" onClick={onSent}>Send Receipt via WhatsApp</a>
      ) : (
        <div className="receipt-note">Add a phone number to send this receipt via WhatsApp.</div>
      )}
    </div>
  );
}

export default function SalesPage() {
  return <RequirePermission moduleId="sales"><SalesInner /></RequirePermission>;
}
