"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useData } from "../../../../components/DataContext";
import { PageHeader, Panel, Empty, StatusPill, fmt, fmtDate, digitsOnly } from "../../../../components/UI";

export default function InvoicePage() {
  const { invoiceId } = useParams();
  const { products, branches, customers, config } = useData();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/invoice/${invoiceId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load invoice.");
        setRows(data);
      })
      .catch((e) => setError(e.message));
  }, [invoiceId]);

  if (error) return <div><PageHeader title="Invoice" sub="" /><Empty text={error} /></div>;
  if (!rows) return <Empty text="Loading invoice…" />;

  const first = rows[0];
  const branch = branches.find((b) => b.id === first.branchId);
  const customer = customers.find((c) => c.id === first.customerId);
  const total = rows.reduce((s, r) => s + Number(r.total), 0);
  const paid = rows.reduce((s, r) => s + Number(r.amountPaid), 0);
  const outstanding = rows.reduce((s, r) => s + Number(r.outstanding), 0);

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
    </div>
  );
}
