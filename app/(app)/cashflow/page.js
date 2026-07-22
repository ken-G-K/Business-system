"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, fmt, monthKey, monthLabel, RequirePermission } from "../../../components/UI";

function CashFlowInner() {
  const { sales, purchases, expenses } = useData();

  const monthly = useMemo(() => {
    const map = {};
    const touch = (date) => {
      const key = monthKey(date);
      if (!map[key]) map[key] = { key, label: monthLabel(date), in: 0, out: 0 };
      return map[key];
    };
    sales.forEach((s) => { touch(s.date).in += Number(s.amountPaid); });
    purchases.forEach((p) => { touch(p.date).out += Number(p.amountPaid); });
    expenses.forEach((e) => { touch(e.date).out += Number(e.amount); });
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key));
  }, [sales, purchases, expenses]);

  const cashIn = monthly.reduce((s, m) => s + m.in, 0);
  const cashOut = monthly.reduce((s, m) => s + m.out, 0);

  return (
    <div>
      <PageHeader title="Cash Flow" sub="Actual cash movement — money received and money paid out." actions={<PrintButton />} />
      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <StatCard label="Total Cash In" value={fmt(cashIn)} tone="accent" />
        <StatCard label="Total Cash Out" value={fmt(cashOut)} tone="danger" />
        <StatCard label="Net Cash Flow" value={fmt(cashIn - cashOut)} />
      </div>
      <Panel title="Monthly Cash Flow">
        {monthly.length === 0 ? <Empty text="No cash movement recorded yet." /> : (
          <table className="data-table">
            <thead><tr><th>Month</th><th>Cash In</th><th>Cash Out</th><th>Net</th></tr></thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.key}>
                  <td>{m.label}</td>
                  <td className="num">{fmt(m.in)}</td>
                  <td className="num">{fmt(m.out)}</td>
                  <td className={`num ${m.in - m.out < 0 ? "danger" : ""}`}>{fmt(m.in - m.out)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function CashFlowPage() {
  return <RequirePermission moduleId="cashflow"><CashFlowInner /></RequirePermission>;
}
