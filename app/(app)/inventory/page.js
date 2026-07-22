"use client";
import { useData } from "../../../components/DataContext";
import { PageHeader, PrintButton, Panel, Empty, fmt, RequirePermission } from "../../../components/UI";

function InventoryInner() {
  const { products } = useData();
  return (
    <div>
      <PageHeader title="Inventory" sub="Stock updates automatically from Sales and Purchases." actions={<PrintButton />} />
      <Panel title="Stock Levels">
        {products.length === 0 ? <Empty text="No products set up yet — add some under Setup." /> : (
          <table className="data-table">
            <thead><tr><th>Product</th><th>Category</th><th>Cost Price</th><th>Selling Price</th><th>Stock</th><th>Reorder Level</th><th>Status</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td className="muted">{p.category}</td>
                  <td className="num">{fmt(p.costPrice)}</td>
                  <td className="num">{fmt(p.sellingPrice)}</td>
                  <td className="num">{p.stock}</td>
                  <td className="num muted">{p.reorderLevel}</td>
                  <td>{p.stock <= p.reorderLevel ? <span className="pill pill-unpaid">Reorder</span> : <span className="pill pill-paid">OK</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

export default function InventoryPage() {
  return <RequirePermission moduleId="inventory"><InventoryInner /></RequirePermission>;
}
