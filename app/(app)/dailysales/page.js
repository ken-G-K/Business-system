"use client";
import { useMemo, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, StatusPill, fmt, fmtDate, dateKey, todayISO, RequirePermission } from "../../../components/UI";

function DailySalesInner() {
  const { sales, products, branches } = useData();
  const [date, setDate] = useState(todayISO());

  const dayRows = useMemo(() => sales.filter((s) => dateKey(s.date) === date), [sales, date]);

  const totals = useMemo(() => ({
    revenue: dayRows.reduce((s, x) => s + Number(x.total), 0),
    profit: dayRows.reduce((s, x) => s + Number(x.profit), 0),
    collected: dayRows.reduce((s, x) => s + Number(x.amountPaid), 0),
    outstanding: dayRows.reduce((s, x) => s + Math.max(0, Number(x.outstanding)), 0),
    count: dayRows.length,
  }), [dayRows]);

  const byBranch = useMemo(() => {
    const map = {};
    dayRows.forEach((s) => {
      const name = branches.find((b) => b.id === s.branchId)?.name || "Unknown";
      if (!map[name]) map[name] = { name, revenue: 0, count: 0 };
      map[name].revenue += Number(s.total);
      map[name].count += 1;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [dayRows, branches]);

  return (
    <div>
      <PageHeader title="Daily Sales Report" sub={`Every sale recorded on ${fmtDate(date)}.`} actions={<PrintButton />} />
      <Panel title="Choose a Day" className="no-print">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 6, fontSize: 13.5 }} />
      </Panel>

      <div className="stat-grid">
        <StatCard label="Sales Made" value={totals.count} />
        <StatCard label="Revenue" value={fmt(totals.revenue)} />
        <StatCard label="Profit" value={fmt(totals.profit)} tone="accent" />
        <StatCard label="Collected" value={fmt(totals.collected)} tone="accent" />
        <StatCard label="Outstanding" value={fmt(totals.outstanding)} tone="danger" />
      </div>

      <div className="two-col align-top">
        <Panel title="Transactions">
          {dayRows.length === 0 ? <Empty text="No sales recorded on this day." /> : (
            <table className="data-table">
              <thead><tr><th>Branch</th><th>Product</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {dayRows.map((s) => (
                  <tr key={s.id}>
                    <td>{branches.find((b) => b.id === s.branchId)?.name || "—"}</td>
                    <td>{products.find((p) => p.id === s.productId)?.name || "—"}</td>
                    <td className="num">{s.qty}</td>
                    <td className="num">{fmt(s.total)}</td>
                    <td><StatusPill status={s.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title="By Branch">
          {byBranch.length === 0 ? <Empty text="No sales recorded on this day." /> : (
            <table className="data-table">
              <thead><tr><th>Branch</th><th>Sales</th><th>Revenue</th></tr></thead>
              <tbody>{byBranch.map((b) => <tr key={b.name}><td>{b.name}</td><td className="num">{b.count}</td><td className="num">{fmt(b.revenue)}</td></tr>)}</tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default function DailySalesPage() {
  return <RequirePermission moduleId="dailysales"><DailySalesInner /></RequirePermission>;
}
