"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Empty, fmt, RequirePermission } from "../../../components/UI";

function ProfitLossInner() {
  const { sales, expenses } = useData();

  const revenue = sales.reduce((s, x) => s + Number(x.total), 0);
  const cogs = sales.reduce((s, x) => s + Number(x.costTotal), 0);
  const grossProfit = revenue - cogs;
  const expenseTotal = expenses.reduce((s, x) => s + Number(x.amount), 0);
  const netProfit = grossProfit - expenseTotal;

  const expenseByCategory = useMemo(() => {
    const map = {};
    expenses.forEach((e) => { map[e.category] = (map[e.category] || 0) + Number(e.amount); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  return (
    <div>
      <PageHeader title="Profit & Loss Statement" sub="Revenue, cost of goods, and expenses — all time." />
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
        {expenseByCategory.length === 0 ? <Empty text="No expenses recorded yet." /> : (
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
