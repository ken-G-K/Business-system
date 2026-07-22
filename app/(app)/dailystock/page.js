"use client";
import { useMemo, useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, fmtDate, dateKey, todayISO, RequirePermission } from "../../../components/UI";

// Historical stock isn't stored day-by-day — it's reconstructed by taking
// today's live stock figure and undoing every sale/purchase that happened
// AFTER the chosen date, since every transaction has a date attached.
function useDailyStock(date) {
  const { products, sales, purchases } = useData();

  return useMemo(() => {
    return products.map((p) => {
      const soldOnDay = sales.filter((s) => s.productId === p.id && dateKey(s.date) === date).reduce((sum, s) => sum + Number(s.qty), 0);
      const purchasedOnDay = purchases.filter((x) => x.productId === p.id && dateKey(x.date) === date).reduce((sum, x) => sum + Number(x.qty), 0);

      const soldAfter = sales.filter((s) => s.productId === p.id && dateKey(s.date) > date).reduce((sum, s) => sum + Number(s.qty), 0);
      const purchasedAfter = purchases.filter((x) => x.productId === p.id && dateKey(x.date) > date).reduce((sum, x) => sum + Number(x.qty), 0);

      const closingStock = Number(p.stock) - purchasedAfter + soldAfter;
      const openingStock = closingStock - purchasedOnDay + soldOnDay;

      return {
        id: p.id, name: p.name, category: p.category,
        openingStock, purchasedOnDay, soldOnDay, closingStock,
        reorderLevel: p.reorderLevel,
      };
    });
  }, [products, sales, purchases, date]);
}

function DailyStockInner() {
  const [date, setDate] = useState(todayISO());
  const rows = useDailyStock(date);
  const isToday = date === todayISO();

  return (
    <div>
      <PageHeader title="Daily Stock Report" sub={`Opening stock, movement, and closing stock for ${fmtDate(date)}.`} actions={<PrintButton />} />
      <Panel title="Choose a Day" className="no-print">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 6, fontSize: 13.5 }} />
        {isToday && <span className="muted" style={{ marginLeft: 10, fontSize: 12.5 }}>Showing today — closing stock matches your live Inventory page.</span>}
      </Panel>
      <Panel title="Stock Movement">
        {rows.length === 0 ? <Empty text="No products set up yet." /> : (
          <table className="data-table">
            <thead><tr><th>Product</th><th>Opening Stock</th><th>Purchased</th><th>Sold</th><th>Closing Stock</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td className="num">{r.openingStock}</td>
                  <td className="num accent">{r.purchasedOnDay > 0 ? `+${r.purchasedOnDay}` : 0}</td>
                  <td className="num danger">{r.soldOnDay > 0 ? `-${r.soldOnDay}` : 0}</td>
                  <td className="num"><strong>{r.closingStock}</strong></td>
                  <td>{r.closingStock <= r.reorderLevel ? <span className="pill pill-unpaid">Reorder</span> : <span className="pill pill-paid">OK</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function DailyStockPage() {
  return <RequirePermission moduleId="dailystock"><DailyStockInner /></RequirePermission>;
}
