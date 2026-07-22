"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, daysSince, RequirePermission } from "../../../components/UI";

function AgingInner() {
  const { sales, customers } = useData();
  const customerMap = useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers]);

  const rows = useMemo(() => {
    const map = {};
    sales.filter((s) => s.outstanding > 0).forEach((s) => {
      const key = s.customerId || `walkin-${s.customerPhone || "unknown"}`;
      const name = customerMap[s.customerId]?.name || "Walk-in / unrecorded";
      if (!map[key]) map[key] = { name, b0: 0, b30: 0, b60: 0, b90: 0, total: 0 };
      const days = daysSince(s.date);
      const amt = Number(s.outstanding);
      if (days <= 30) map[key].b0 += amt;
      else if (days <= 60) map[key].b30 += amt;
      else if (days <= 90) map[key].b60 += amt;
      else map[key].b90 += amt;
      map[key].total += amt;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [sales, customerMap]);

  const colTotal = (key) => rows.reduce((s, r) => s + r[key], 0);

  return (
    <div>
      <PageHeader title="Customer Aging" sub="How long each customer's balance has been outstanding." actions={<PrintButton />} />
      <Panel title="Aging Buckets">
        {rows.length === 0 ? <Empty text="No outstanding balances to age." /> : (
          <table className="data-table">
            <thead><tr><th>Client</th><th>0–30 days</th><th>31–60 days</th><th>61–90 days</th><th>90+ days</th><th>Total</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td className="num">{fmt(r.b0)}</td>
                  <td className="num">{fmt(r.b30)}</td>
                  <td className="num warn">{fmt(r.b60)}</td>
                  <td className="num danger">{fmt(r.b90)}</td>
                  <td className="num"><strong>{fmt(r.total)}</strong></td>
                </tr>
              ))}
              <tr className="total-row">
                <td>Total</td>
                <td className="num">{fmt(colTotal("b0"))}</td>
                <td className="num">{fmt(colTotal("b30"))}</td>
                <td className="num">{fmt(colTotal("b60"))}</td>
                <td className="num">{fmt(colTotal("b90"))}</td>
                <td className="num">{fmt(colTotal("total"))}</td>
              </tr>
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function AgingPage() {
  return <RequirePermission moduleId="aging"><AgingInner /></RequirePermission>;
}
