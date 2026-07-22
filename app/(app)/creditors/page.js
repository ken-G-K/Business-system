"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, fmt, RequirePermission } from "../../../components/UI";

function CreditorsInner() {
  const { purchases, suppliers } = useData();
  const supplierMap = useMemo(() => Object.fromEntries(suppliers.map((s) => [s.id, s])), [suppliers]);

  const rows = useMemo(() => {
    const map = {};
    purchases.filter((p) => p.outstanding > 0).forEach((p) => {
      const name = supplierMap[p.supplierId]?.name || "Unknown supplier";
      if (!map[p.supplierId]) map[p.supplierId] = { name, outstanding: 0, count: 0 };
      map[p.supplierId].outstanding += Number(p.outstanding);
      map[p.supplierId].count += 1;
    });
    return Object.values(map).sort((a, b) => b.outstanding - a.outstanding);
  }, [purchases, supplierMap]);

  const total = rows.reduce((s, r) => s + r.outstanding, 0);

  return (
    <div>
      <PageHeader title="Creditors Report" sub="What you owe suppliers on credit purchases." actions={<PrintButton />} />
      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <StatCard label="Total Owed" value={fmt(total)} tone="warn" />
        <StatCard label="Suppliers Owed" value={rows.length} />
      </div>
      <Panel title="Outstanding to Suppliers">
        {rows.length === 0 ? <Empty text="No outstanding supplier balances." /> : (
          <table className="data-table">
            <thead><tr><th>Supplier</th><th>Unpaid Purchases</th><th>Outstanding</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}><td>{r.name}</td><td className="num">{r.count}</td><td className="num warn">{fmt(r.outstanding)}</td></tr>)}</tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function CreditorsPage() {
  return <RequirePermission moduleId="creditors"><CreditorsInner /></RequirePermission>;
}
