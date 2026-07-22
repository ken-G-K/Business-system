"use client";
import { useMemo, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Field, Empty, fmt, dateKey, todayISO, RequirePermission } from "../../../components/UI";

function firstOfMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function ProfitLossInner() {
  const { sales, expenses } = useData();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const inRange = (d) => {
    const k = dateKey(d);
    if (from && k < from) return false;
    if (to && k > to) return false;
    return true;
  };

  const filteredSales = useMemo(() => sales.filter((s) => inRange(s.date)), [sales, from, to]);
  const filteredExpenses = useMemo(() => expenses.filter((e) => inRange(e.date)), [expenses, from, to]);

  const revenue = filteredSales.reduce((s, x) => s + Number(x.total), 0);
  const cogs = filteredSales.reduce((s, x) => s + Number(x.costTotal), 0);
  const grossProfit = revenue - cogs;
  const expenseTotal = filteredExpenses.reduce((s, x) => s + Number(x.amount), 0);
  const netProfit = grossProfit - expenseTotal;

  const expenseByCategory = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => { map[e.category] = (map[e.category] || 0) + Number(e.amount); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredExpenses]);

  const rangeLabel = from || to ? `${from ? from : "the beginning"} to ${to ? to : "today"}` : "all time";

  return (
    <div>
      <PageHeader title="Profit & Loss Statement" sub={`Revenue, cost of goods, and expenses — ${rangeLabel}.`} actions={<PrintButton />} />

      <Panel title="Date Range" className="no-print">
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
          <Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
          <button className="btn-primary" type="button" onClick={() => { setFrom(firstOfMonth()); setTo(todayISO()); }}>This Month</button>
          <button className="btn-primary" type="button" onClick={() => { setFrom(""); setTo(""); }}>All Time</button>
        </div>
      </Panel>

      <Panel title="Summary">
        <table className="ledger-table">
          <tbody>
            <tr><td>Sales Revenue</td><td className="num">{fmt(revenue)}</td></tr>
            <tr><td>Cost of Goods Sold</td><td className="num">({fmt(cogs)})</td></tr>
            <tr className="subtotal"><td>Gross Profit</td><td className="num">{fmt(grossProfit)}</td></tr>
            <tr><td>Operating Expenses</td><td className="num">({fmt(expenseTotal)})</td></tr>
            <tr className="total-row"><td>Net Profit</td><td className="num">{fmt(netProfit)}</td></tr>
          </tbody>
        </table>
      </Panel>
      <Panel title="Expenses by Category">
        {expenseByCategory.length === 0 ? <Empty text="No expenses recorded in this range." /> : (
          <table className="data-table">
            <thead><tr><th>Category</th><th>Amount</th></tr></thead>
            <tbody>{expenseByCategory.map(([cat, amt]) => <tr key={cat}><td>{cat}</td><td className="num">{fmt(amt)}</td></tr>)}</tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function ProfitLossPage() {
  return <RequirePermission moduleId="pnl"><ProfitLossInner /></RequirePermission>;
}
