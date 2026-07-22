"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, fmt, RequirePermission } from "../../../components/UI";

function BalanceSheetInner() {
  const { sales, purchases, expenses, products, capitalEntries } = useData();

  const figures = useMemo(() => {
    const collected = sales.reduce((s, x) => s + Number(x.amountPaid), 0);
    const paidToSuppliers = purchases.reduce((s, x) => s + Number(x.amountPaid), 0);
    const expenseTotal = expenses.reduce((s, x) => s + Number(x.amount), 0);
    const contributions = capitalEntries.filter((e) => e.type === "contribution").reduce((s, e) => s + Number(e.amount), 0);
    const drawings = capitalEntries.filter((e) => e.type === "drawing").reduce((s, e) => s + Number(e.amount), 0);
    const cash = collected - paidToSuppliers - expenseTotal + contributions - drawings;

    const receivables = sales.reduce((s, x) => s + Math.max(0, Number(x.outstanding)), 0);
    const inventoryValue = products.reduce((s, p) => s + Number(p.stock) * Number(p.costPrice), 0);
    const totalAssets = cash + receivables + inventoryValue;

    const payables = purchases.reduce((s, x) => s + Math.max(0, Number(x.outstanding)), 0);
    const totalLiabilities = payables;

    const revenue = sales.reduce((s, x) => s + Number(x.total), 0);
    const cogs = sales.reduce((s, x) => s + Number(x.costTotal), 0);
    const retainedEarnings = revenue - cogs - expenseTotal;
    const ownersCapital = contributions - drawings;
    const totalEquity = retainedEarnings + ownersCapital;

    const impliedFromAssets = totalAssets - totalLiabilities;
    const reconciliationGap = impliedFromAssets - totalEquity;

    return { cash, receivables, inventoryValue, totalAssets, payables, totalLiabilities, retainedEarnings, ownersCapital, totalEquity, reconciliationGap };
  }, [sales, purchases, expenses, products, capitalEntries]);

  return (
    <div>
      <PageHeader title="Balance Sheet" sub="What the business owns, owes, and is worth right now." actions={<PrintButton />} />

      <div className="two-col align-top">
        <Panel title="Assets">
          <table className="ledger-table">
            <tbody>
              <tr><td>Cash on Hand</td><td className="num">{fmt(figures.cash)}</td></tr>
              <tr><td>Accounts Receivable (Debtors)</td><td className="num">{fmt(figures.receivables)}</td></tr>
              <tr><td>Inventory (at cost)</td><td className="num">{fmt(figures.inventoryValue)}</td></tr>
              <tr className="total-row"><td>Total Assets</td><td className="num">{fmt(figures.totalAssets)}</td></tr>
            </tbody>
          </table>
        </Panel>

        <Panel title="Liabilities">
          <table className="ledger-table">
            <tbody>
              <tr><td>Accounts Payable (Creditors)</td><td className="num">{fmt(figures.payables)}</td></tr>
              <tr className="total-row"><td>Total Liabilities</td><td className="num">{fmt(figures.totalLiabilities)}</td></tr>
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel title="Equity">
        <table className="ledger-table">
          <tbody>
            <tr><td>Retained Earnings (net profit to date)</td><td className="num">{fmt(figures.retainedEarnings)}</td></tr>
            <tr><td>Owner's Capital (tracked — see Capital & Drawings)</td><td className="num">{fmt(figures.ownersCapital)}</td></tr>
            <tr className="total-row"><td>Total Equity</td><td className="num">{fmt(figures.totalEquity)}</td></tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="Check: Assets = Liabilities + Equity">
        <table className="ledger-table">
          <tbody>
            <tr><td>Total Assets</td><td className="num">{fmt(figures.totalAssets)}</td></tr>
            <tr><td>Total Liabilities + Equity</td><td className="num">{fmt(figures.totalLiabilities + figures.totalEquity)}</td></tr>
          </tbody>
        </table>
        {Math.abs(figures.reconciliationGap) > 1 ? (
          <p style={{ fontSize: 13, color: "var(--danger)", marginTop: 10 }}>
            These don't quite match — off by {fmt(Math.abs(figures.reconciliationGap))}. That
            usually means some cash movement happened outside this system (e.g. a cash expense
            or capital contribution that wasn't recorded here). Check Expenses and Capital & Drawings
            for anything missing.
          </p>
        ) : (
          <p style={{ fontSize: 13, color: "var(--accent-dark)", marginTop: 10 }}>
            These match — your books are fully reconciled.
          </p>
        )}
      </Panel>
    </div>
  );
}

export default function BalanceSheetPage() {
  return <RequirePermission moduleId="balancesheet"><BalanceSheetInner /></RequirePermission>;
}
