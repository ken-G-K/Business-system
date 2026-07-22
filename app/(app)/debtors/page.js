"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, fmt, fmtDate, RequirePermission } from "../../../components/UI";

function DebtorsInner() {
  const { sales, customers } = useData();
  const customerMap = useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers]);

  const rows = useMemo(() => {
    const map = {};
    sales.filter((s) => s.outstanding > 0).forEach((s) => {
      const key = s.customerId || `walkin-${s.customerPhone || "unknown"}`;
      const name = customerMap[s.customerId]?.name || "Walk-in / unrecorded";
      if (!map[key]) map[key] = { name, phone: s.customerPhone, outstanding: 0, lastSale: s.date, count: 0 };
      map[key].outstanding += Number(s.outstanding);
      map[key].count += 1;
      if (s.date > map[key].lastSale) map[key].lastSale = s.date;
    });
    return Object.values(map).sort((a, b) => b.outstanding - a.outstanding);
  }, [sales, customerMap]);

  const totalOutstanding = rows.reduce((s, r) => s + r.outstanding, 0);

  return (
    <div>
      <PageHeader title="Debtors Report" sub="Customers with an outstanding balance." actions={<PrintButton />} />
      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <StatCard label="Total Outstanding" value={fmt(totalOutstanding)} tone="danger" />
        <StatCard label="Customers Owing" value={rows.length} />
      </div>
      <Panel title="Outstanding Balances">
        {rows.length === 0 ? <Empty text="No outstanding customer balances — nice." /> : (
          <table className="data-table">
            <thead><tr><th>Client</th><th>Phone</th><th>Unpaid Sales</th><th>Last Sale</th><th>Outstanding</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td className="muted">{r.phone || "—"}</td>
                  <td className="num">{r.count}</td>
                  <td>{fmtDate(r.lastSale)}</td>
                  <td className="num danger">{fmt(r.outstanding)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function DebtorsPage() {
  return <RequirePermission moduleId="debtors"><DebtorsInner /></RequirePermission>;
}
