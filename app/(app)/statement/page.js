"use client";
import { useMemo, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, fmtDate, RequirePermission } from "../../../components/UI";

function StatementInner() {
  const { sales, customers, products } = useData();
  const [customerId, setCustomerId] = useState("");
  const rows = useMemo(
    () => sales.filter((s) => s.customerId === customerId).sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [sales, customerId]
  );
  let running = 0;

  return (
    <div>
      <PageHeader title="Statement of Account" sub="Full transaction history for a single customer." actions={<PrintButton />} />
      <Panel title="Select Customer" className="no-print">
        <select className="select-wide" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Choose a customer…</option>
          {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Panel>
      <Panel title={customerId ? `Statement — ${customers.find((c) => c.id === customerId)?.name}` : "Statement"}>
        {!customerId ? <Empty text="Choose a customer to view their statement." /> :
          rows.length === 0 ? <Empty text="No transactions for this customer yet." /> : (
          <table className="data-table">
            <thead><tr><th>Date</th><th>Product</th><th>Total</th><th>Paid</th><th>Balance</th><th>Running Balance</th></tr></thead>
            <tbody>
              {rows.map((s) => {
                running += Number(s.outstanding);
                return (
                  <tr key={s.id}>
                    <td>{fmtDate(s.date)}</td>
                    <td>{products.find((p) => p.id === s.productId)?.name || "—"}</td>
                    <td className="num">{fmt(s.total)}</td>
                    <td className="num">{fmt(s.amountPaid)}</td>
                    <td className={`num ${s.outstanding > 0 ? "danger" : ""}`}>{fmt(s.outstanding)}</td>
                    <td className="num"><strong>{fmt(running)}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function StatementPage() {
  return <RequirePermission moduleId="statement"><StatementInner /></RequirePermission>;
}
