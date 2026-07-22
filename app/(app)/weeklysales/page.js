"use client";
import { useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, fmt, fmtDate, dateKey, todayISO, weekRange, RequirePermission } from "../../../components/UI";

function WeeklySalesInner() {
  const { sales } = useData();
  const [anchorDate, setAnchorDate] = useState(todayISO());

  const days = useMemo(() => weekRange(anchorDate), [anchorDate]);

  const byDay = useMemo(() => {
    return days.map((key) => {
      const rows = sales.filter((s) => dateKey(s.date) === key);
      return {
        key,
        label: fmtDate(key).slice(0, 6), // e.g. "22 Jul"
        revenue: rows.reduce((s, x) => s + Number(x.total), 0),
        profit: rows.reduce((s, x) => s + Number(x.profit), 0),
        count: rows.length,
      };
    });
  }, [days, sales]);

  const totals = useMemo(() => ({
    revenue: byDay.reduce((s, d) => s + d.revenue, 0),
    profit: byDay.reduce((s, d) => s + d.profit, 0),
    count: byDay.reduce((s, d) => s + d.count, 0),
  }), [byDay]);

  function shiftWeek(deltaDays) {
    const d = new Date(`${anchorDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + deltaDays);
    setAnchorDate(dateKey(d));
  }

  return (
    <div>
      <PageHeader title="Weekly Sales Report" sub="Monday through Sunday, day by day." actions={<PrintButton />} />
      <Panel title={`Week of ${fmtDate(days[0])} — ${fmtDate(days[6])}`} className="no-print">
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button className="btn-primary" type="button" onClick={() => shiftWeek(-7)}>← Previous Week</button>
          <button className="btn-primary" type="button" onClick={() => setAnchorDate(todayISO())}>This Week</button>
          <button className="btn-primary" type="button" onClick={() => shiftWeek(7)}>Next Week →</button>
        </div>
      </Panel>

      <div className="stat-grid">
        <StatCard label="Sales Made" value={totals.count} />
        <StatCard label="Revenue" value={fmt(totals.revenue)} />
        <StatCard label="Profit" value={fmt(totals.profit)} tone="accent" />
      </div>

      <Panel title="Revenue by Day">
        {totals.count === 0 ? <Empty text="No sales recorded this week." /> : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byDay}>
              <CartesianGrid stroke="#E4E1D8" vertical={false} />
              <XAxis dataKey="label" stroke="#726F66" fontSize={12} />
              <YAxis stroke="#726F66" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Bar dataKey="revenue" fill="#2E8B6F" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Panel>

      <Panel title="Day by Day">
        <table className="data-table">
          <thead><tr><th>Day</th><th>Sales</th><th>Revenue</th><th>Profit</th></tr></thead>
          <tbody>
            {byDay.map((d) => (
              <tr key={d.key}>
                <td>{fmtDate(d.key)}</td>
                <td className="num">{d.count}</td>
                <td className="num">{fmt(d.revenue)}</td>
                <td className="num accent">{fmt(d.profit)}</td>
              </tr>
            ))}
            <tr className="total-row">
              <td>Total</td>
              <td className="num">{totals.count}</td>
              <td className="num">{fmt(totals.revenue)}</td>
              <td className="num">{fmt(totals.profit)}</td>
            </tr>
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

export default function WeeklySalesPage() {
  return <RequirePermission moduleId="weeklysales"><WeeklySalesInner /></RequirePermission>;
}
