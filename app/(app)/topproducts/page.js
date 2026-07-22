"use client";
import { useMemo } from "react";
import { ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, RequirePermission } from "../../../components/UI";

function TopProductsInner() {
  const { sales, products } = useData();
  const productMap = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);

  const rows = useMemo(() => {
    const map = {};
    sales.forEach((s) => {
      const name = productMap[s.productId]?.name || "Unknown";
      if (!map[name]) map[name] = { name, qty: 0, revenue: 0, profit: 0 };
      map[name].qty += Number(s.qty); map[name].revenue += Number(s.total); map[name].profit += Number(s.profit);
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [sales, productMap]);

  return (
    <div>
      <PageHeader title="Top Products" sub="Ranked by total sales value." actions={<PrintButton />} />
      <Panel title="Product Performance">
        {rows.length === 0 ? <Empty text="No sales recorded yet." /> : (
          <>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={rows.slice(0, 8)}>
                <CartesianGrid stroke="#E4E1D8" vertical={false} />
                <XAxis dataKey="name" stroke="#726F66" fontSize={11} angle={-15} textAnchor="end" height={60} />
                <YAxis stroke="#726F66" fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="revenue" fill="#2E8B6F" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <table className="data-table" style={{ marginTop: 16 }}>
              <thead><tr><th>Product</th><th>Qty Sold</th><th>Revenue</th><th>Profit</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.name}><td>{r.name}</td><td className="num">{r.qty}</td><td className="num">{fmt(r.revenue)}</td><td className="num accent">{fmt(r.profit)}</td></tr>)}</tbody>
            </table>
          </>
        )}
      </Panel>
    </div>
  );
}

export default function TopProductsPage() {
  return <RequirePermission moduleId="topproducts"><TopProductsInner /></RequirePermission>;
}
