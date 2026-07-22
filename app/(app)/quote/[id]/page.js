"use client";
import { useParams } from "next/navigation";
import { useData } from "../../../../components/DataContext";
import { PageHeader, Panel, Empty, fmt, fmtDate, digitsOnly } from "../../../../components/UI";

export default function QuotePrintPage() {
  const { id } = useParams();
  const { quotations, products, branches, customers, config } = useData();

  const q = quotations.find((x) => x.id === id);
  if (!q) return <Empty text="Quotation not found." />;

  const branch = branches.find((b) => b.id === q.branchId);
  const customer = customers.find((c) => c.id === q.customerId);
  const items = q.items || [];
  const total = items.reduce((s, it) => s + Number(it.qty) * Number(it.unitPrice), 0);

  const waLink = q.customerPhone ? (() => {
    const lines = [
      `Quotation from ${config?.businessName || "us"}`,
      `Date: ${fmtDate(q.date)}`,
      ...items.map((it) => `${it.qty} x ${products.find((p) => p.id === it.productId)?.name || "Item"} @ ${fmt(it.unitPrice)} = ${fmt(it.qty * it.unitPrice)}`),
      `Total: ${fmt(total)}`,
      "This is a quotation, not an invoice — no payment is due yet.",
    ];
    return `https://wa.me/${digitsOnly(q.customerPhone)}?text=${encodeURIComponent(lines.join("\n"))}`;
  })() : null;

  return (
    <div>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <PageHeader title="Quotation" sub={`Status: ${q.status}`} />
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
              <div style={{ fontWeight: 700, fontSize: 18 }}>QUOTATION</div>
              <div className="muted">{fmtDate(q.date)}</div>
              <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: 11 }}>#{q.id.slice(0, 8).toUpperCase()}</div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <div className="muted" style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>Prepared For</div>
            <div style={{ fontWeight: 600 }}>{customer?.name || "Walk-in Customer"}</div>
            {q.customerPhone && <div className="muted">{q.customerPhone}</div>}
          </div>

          <table className="data-table">
            <thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td>{products.find((p) => p.id === it.productId)?.name || "—"}</td>
                  <td className="num">{it.qty}</td>
                  <td className="num">{fmt(it.unitPrice)}</td>
                  <td className="num">{fmt(it.qty * it.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="ledger-table" style={{ marginTop: 16, maxWidth: 320, marginLeft: "auto" }}>
            <tbody>
              <tr className="total-row"><td>Estimated Total</td><td className="num">{fmt(total)}</td></tr>
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 12, marginTop: 16, textAlign: "right", fontStyle: "italic" }}>
            This is a quotation only — no payment is due, and no stock has been reserved.
          </p>
        </div>
      </Panel>
    </div>
  );
}
