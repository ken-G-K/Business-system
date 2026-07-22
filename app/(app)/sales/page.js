"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Empty, StatusPill, fmt, fmtDate, RequirePermission } from "../../../components/UI";

function SalesInner() {
  const { sales, products, branches, customers, confirmInvoice } = useData();

  const groups = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      if (!map[s.invoiceId]) {
        map[s.invoiceId] = {
          invoiceId: s.invoiceId, date: s.date, branchId: s.branchId, customerId: s.customerId,
          invoiced: s.invoiced, items: [], total: 0, paid: 0, outstanding: 0,
        };
      }
      const g = map[s.invoiceId];
      g.items.push(s);
      g.total += Number(s.total);
      g.paid += Number(s.amountPaid);
      g.outstanding += Number(s.outstanding);
    });
    return Object.values(map).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [sales]);

  return (
    <div>
      <PageHeader title="Sales" sub="Confirmed orders from approved quotations. Confirm as an invoice, then record payments." />
      <Panel title="">
        <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 4px" }}>
          New sales always start as a <Link href="/quotations" className="link-send">Quotation</Link> — once approved, they appear here automatically.
        </p>
      </Panel>

      <Panel title="Orders">
        {groups.length === 0 ? <Empty text="No sales yet — approve a quotation to see one here." /> : (
          <table className="data-table">
            <thead><tr><th>Date</th><th>Branch</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <GroupRow key={g.invoiceId} g={g} branches={branches} customers={customers} products={products} onConfirm={confirmInvoice} />
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

function GroupRow({ g, branches, customers, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const branch = branches.find((b) => b.id === g.branchId);
  const customer = customers.find((c) => c.id === g.customerId);
  const overallStatus = g.outstanding <= 0.01 ? "Paid" : g.paid > 0 ? "Partly Paid" : "Not Paid";

  async function handleConfirm() {
    setBusy(true);
    try { await onConfirm(g.invoiceId); } finally { setBusy(false); }
  }

  return (
    <tr>
      <td>{fmtDate(g.date)}</td>
      <td>{branch?.name || "—"}</td>
      <td>{customer?.name || "Walk-in"}</td>
      <td className="num">{g.items.length}</td>
      <td className="num">{fmt(g.total)}</td>
      <td>
        {g.invoiced ? <StatusPill status={overallStatus} /> : <span className="pill pill-partial">Pending Invoice</span>}
      </td>
      <td>
        {g.invoiced ? (
          <Link href={`/invoice/${g.invoiceId}`} className="link-send">View Invoice</Link>
        ) : (
          <button className="icon-btn" onClick={handleConfirm} disabled={busy}>{busy ? "Confirming…" : "Confirm as Invoice"}</button>
        )}
      </td>
    </tr>
  );
}

export default function SalesPage() {
  return <RequirePermission moduleId="sales"><SalesInner /></RequirePermission>;
}
