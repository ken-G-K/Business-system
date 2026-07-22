"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useData } from "../../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, StatusPill, fmt, fmtDate, todayISO, digitsOnly } from "../../../../components/UI";

export default function InvoicePage() {
  const { invoiceId } = useParams();
  const { sales, products, branches, customers, config, confirmInvoice, addPayment } = useData();
  const [payments, setPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [confirming, setConfirming] = useState(false);

  const rows = sales.filter((s) => s.invoiceId === invoiceId);

  useEffect(() => {
    fetch(`/api/invoice/${invoiceId}/payments`)
      .then((res) => res.json())
      .then(setPayments)
      .finally(() => setLoadingPayments(false));
  }, [invoiceId]);

  if (rows.length === 0) return <Empty text="Invoice not found." />;

  const first = rows[0];
  const branch = branches.find((b) => b.id === first.branchId);
  const customer = customers.find((c) => c.id === first.customerId);
  const total = rows.reduce((s, r) => s + Number(r.total), 0);
  const paid = rows.reduce((s, r) => s + Number(r.amountPaid), 0);
  const outstanding = rows.reduce((s, r) => s + Number(r.outstanding), 0);

  async function handleConfirm() {
    setConfirming(true);
    try { await confirmInvoice(invoiceId); } finally { setConfirming(false); }
  }

  if (!first.invoiced) {
    return (
      <div>
        <PageHeader title="Sale" sub="This order hasn't been confirmed as an invoice yet — no payment can be recorded until it is." />
        <Panel title="Items">
          <table className="data-table">
            <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{products.find((p) => p.id === r.productId)?.name || "—"}</td>
                  <td className="num">{r.qty}</td>
                  <td className="num">{fmt(r.unitPrice)}</td>
                  <td className="num">{fmt(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="form-total">Total: <strong>{fmt(total)}</strong></div>
          <button className="btn-primary" onClick={handleConfirm} disabled={confirming}>{confirming ? "Confirming…" : "Confirm as Invoice"}</button>
        </Panel>
      </div>
    );
  }

  const waLink = first.customerPhone ? (() => {
    const lines = [
      `Invoice from ${config?.businessName || "us"}`,
      `Date: ${fmtDate(first.date)}`,
      ...rows.map((r) => `${r.qty} x ${products.find((p) => p.id === r.productId)?.name || "Item"} @ ${fmt(r.unitPrice)} = ${fmt(r.total)}`),
      `Total: ${fmt(total)}`,
      `Paid: ${fmt(paid)}${outstanding > 0 ? ` (Balance: ${fmt(outstanding)})` : ""}`,
    ];
    return `https://wa.me/${digitsOnly(first.customerPhone)}?text=${encodeURIComponent(lines.join("\n"))}`;
  })() : null;

  return (
    <div>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <PageHeader title="Invoice" sub={`Invoice #${invoiceId.slice(0, 8).toUpperCase()}`} />
        <div style={{ display: "flex", gap: 10 }}>
          {waLink && <a className="btn-whatsapp" style={{ width: "auto", padding: "10px 16px" }} href={waLink} target="_blank" rel="noreferrer">Send via WhatsApp</a>}
          <button className="btn-primary" onClick={() => window.print()}>Print / Save as PDF</button>
        </div>
      </div>

      <Panel title="">
        <div style={{ padding: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
            <div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700 }}>{config?.businessName || "Business"}</div>
              <div className="muted">{branch?.name}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontWeight: 700, fontSize: 18 }}>INVOICE</div>
              <div className="muted">{fmtDate(first.date)}</div>
              <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>#{invoiceId.slice(0, 8).toUpperCase()}</div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>Billed To</div>
            <div style={{ fontWeight: 600 }}>{customer?.name || "Walk-in Customer"}</div>
            {first.customerPhone && <div className="muted">{first.customerPhone}</div>}
          </div>

          <table className="data-table">
            <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{products.find((p) => p.id === r.productId)?.name || "—"}</td>
                  <td className="num">{r.qty}</td>
                  <td className="num">{fmt(r.unitPrice)}</td>
                  <td className="num">{fmt(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="ledger-table" style={{ marginTop: 16, maxWidth: 320, marginLeft: "auto" }}>
            <tbody>
              <tr><td>Total</td><td className="num">{fmt(total)}</td></tr>
              <tr><td>Paid</td><td className="num">{fmt(paid)}</td></tr>
              <tr className="total-row"><td>Balance Due</td><td className="num">{fmt(outstanding)}</td></tr>
            </tbody>
          </table>
          <div style={{ marginTop: 10, textAlign: "right" }}><StatusPill status={first.paymentStatus} /></div>
        </div>
      </Panel>

      <div className="no-print">
        {outstanding > 0.01 && <AddPaymentForm invoiceId={invoiceId} outstanding={outstanding} onAdd={addPayment} onLogged={(p) => setPayments((prev) => [p, ...prev])} />}

        <Panel title="Payment History">
          {loadingPayments ? <Empty text="Loading…" /> : payments.length === 0 ? <Empty text="No payments recorded yet." /> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Notes</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.date)}</td>
                    <td className="num">{fmt(p.amount)}</td>
                    <td className="muted">{p.method || "—"}</td>
                    <td className="muted">{p.notes}</td>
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

function AddPaymentForm({ invoiceId, outstanding, onAdd, onLogged }) {
  const [date, setDate] = useState(todayISO());
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!amount || Number(amount) <= 0) return setError("Enter a valid amount.");
    setSaving(true);
    try {
      const result = await onAdd(invoiceId, { date, amount: Number(amount), method, notes });
      onLogged(result.payment);
      setAmount(""); setNotes("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Record a Payment">
      <form className="form-grid" onSubmit={submit} style={{ maxWidth: 360 }}>
        <Field label="Date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label={`Amount (balance due: ${fmt(outstanding)})`}><input type="number" min="0" max={outstanding} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Method">
          <select value={method} onChange={(e) => setMethod(e.target.value)}>
            <option>Cash</option><option>M-Pesa</option><option>Card</option><option>Bank Transfer</option>
          </select>
        </Field>
        <Field label="Notes"><input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        {error && <div className="form-error">{error}</div>}
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Recording…" : "Record Payment"}</button>
      </form>
    </Panel>
  );
}
