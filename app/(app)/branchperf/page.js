"use client";
import { useMemo } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, RequirePermission } from "../../../components/UI";

function BranchPerfInner() {
  const { sales, branches } = useData();
  const branchMap = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, b])), [branches]);

  const rows = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      const name = branchMap[s.branchId]?.name || "Unknown";
      if (!map[name]) map[name] = { name, revenue: 0, profit: 0, count: 0 };
      map[name].revenue += Number(s.total); map[name].profit += Number(s.profit); map[name].count += 1;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [sales, branchMap]);

  return (
    <div>
      <PageHeader title="Branch Performance" sub="Sales and profit by branch." actions={<PrintButton />} />
      <Panel title="Branches">
        {rows.length === 0 ? <Empty text="No sales recorded yet." /> : (
          <table className="data-table">
            <thead><tr><th>Branch</th><th>Sales Count</th><th>Revenue</th><th>Profit</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.name}><td>{r.name}</td><td className="num">{r.count}</td><td className="num">{fmt(r.revenue)}</td><td className="num accent">{fmt(r.profit)}</td></tr>)}</tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function BranchPerfPage() {
  return <RequirePermission moduleId="branchperf"><BranchPerfInner /></RequirePermission>;
}
