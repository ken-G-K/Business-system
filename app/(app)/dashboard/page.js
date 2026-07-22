"use client";
import { useMemo } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from "recharts";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, StatCard, Empty, fmt, monthKey, monthLabel, RequirePermission } from "../../../components/UI";

const PIE_COLORS = ["#2E8B6F", "#C79A3E", "#B43B2F"];

function DashboardInner() {
  const { products, branches, customers, sales, purchases, loading } = useData();

  const totals = useMemo(() => ({
    revenue: sales.reduce((s, x) => s + Number(x.total), 0),
    grossProfit: sales.reduce((s, x) => s + Number(x.profit), 0),
    collected: sales.reduce((s, x) => s + Number(x.amountPaid), 0),
    outstandingDebtors: sales.reduce((s, x) => s + Math.max(0, Number(x.outstanding)), 0),
    owedCreditors: purchases.reduce((s, x) => s + Math.max(0, Number(x.outstanding)), 0),
    purchaseCost: purchases.reduce((s, x) => s + Number(x.total), 0),
  }), [sales, purchases]);

  const monthlyTrend = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      const key = monthKey(s.date);
      if (!map[key]) map[key] = { key, label: monthLabel(s.date), revenue: 0, profit: 0 };
      map[key].revenue += Number(s.total);
      map[key].profit += Number(s.profit);
    });
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key));
  }, [sales]);

  const productMap = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const customerMap = useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers]);

  const topProducts = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      const name = productMap[s.productId]?.name || "Unknown";
      map[name] = (map[name] || 0) + Number(s.total);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value }));
  }, [sales, productMap]);

  const topDebtors = useMemo(() => {
    const map = {};
    sales.filter((s) => s.outstanding > 0).forEach((s) => {
      const key = s.customerId || "walkin";
      if (!map[key]) map[key] = { name: customerMap[s.customerId]?.name || "Walk-in / unrecorded", value: 0 };
      map[key].value += Number(s.outstanding);
    });
    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [sales, customerMap]);

  const statusBreakdown = useMemo(() => {
    const buckets = { Paid: 0, "Partly Paid": 0, "Not Paid": 0 };
    sales.forEach((s) => { buckets[s.paymentStatus] += Number(s.total); });
    return Object.entries(buckets).map(([name, value]) => ({ name, value }));
  }, [sales]);

  if (loading) return <Empty text="Loading…" />;

  return (
    <div>
      <PageHeader title="Dashboard" sub="All figures pull live from Sales, Purchases, Expenses & Debtors." actions={<PrintButton />} />
      <div className="stat-grid">
        <StatCard label="Total Sales Revenue" value={fmt(totals.revenue)} />
        <StatCard label="Total Gross Profit" value={fmt(totals.grossProfit)} tone="accent" />
        <StatCard label="Total Collected" value={fmt(totals.collected)} tone="accent" />
        <StatCard label="Outstanding (Debtors)" value={fmt(totals.outstandingDebtors)} tone="danger" />
        <StatCard label="Owed (Creditors)" value={fmt(totals.owedCreditors)} tone="warn" />
        <StatCard label="Total Purchases (Cost)" value={fmt(totals.purchaseCost)} />
      </div>

      <div className="two-col">
        <Panel title="Monthly Sales Trend">
          {monthlyTrend.length === 0 ? <Empty text="No sales recorded yet." /> : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={monthlyTrend}>
                <CartesianGrid stroke="#E4E1D8" vertical={false} />
                <XAxis dataKey="label" stroke="#726F66" fontSize={12} />
                <YAxis stroke="#726F66" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Line type="monotone" dataKey="revenue" stroke="#2E8B6F" strokeWidth={2} dot={false} name="Revenue" />
                <Line type="monotone" dataKey="profit" stroke="#C79A3E" strokeWidth={2} dot={false} name="Profit" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Top Products by Sales Value">
          {topProducts.length === 0 ? <Empty text="No sales recorded yet." /> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke="#E4E1D8" horizontal={false} />
                <XAxis type="number" stroke="#726F66" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <YAxis type="category" dataKey="name" stroke="#726F66" fontSize={12} width={100} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="value" fill="#2E8B6F" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      <div className="two-col">
        <Panel title="Top Debtors by Outstanding Balance">
          {topDebtors.length === 0 ? <Empty text="No outstanding balances." /> : (
            <table className="mini-table">
              <thead><tr><th>Client</th><th>Outstanding</th></tr></thead>
              <tbody>{topDebtors.map((d, i) => <tr key={i}><td>{d.name}</td><td className="num danger">{fmt(d.value)}</td></tr>)}</tbody>
            </table>
          )}
        </Panel>
        <Panel title="Payment Status Breakdown (by value)">
          {totals.revenue === 0 ? <Empty text="No sales recorded yet." /> : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusBreakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {statusBreakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => fmt(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return <RequirePermission moduleId="dashboard"><DashboardInner /></RequirePermission>;
}
