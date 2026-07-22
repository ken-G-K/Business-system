"use client";
import { useState } from "react";
import { useData } from "../../../components/DataContext";
import { PageHeader, Panel, Field, Empty, fmt, RequirePermission } from "../../../components/UI";

function SetupInner() {
  const [tab, setTab] = useState("products");
  return (
    <div>
      <PageHeader title="Products & Lists" sub="Manage the master data everything else pulls from." />
      <div className="pill-tabs">
        {[["products", "Products"], ["branches", "Branches"], ["customers", "Customers"], ["suppliers", "Suppliers"], ["business", "Business & Appearance"]].map(([id, label]) => (
          <button key={id} className={`pill-tab ${tab === id ? "active" : ""}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === "products" && <ProductsSetup />}
      {tab === "branches" && <SimpleSetup title="Branches" resource="branches" nameLabel="Branch Name" hasPhone={false} />}
      {tab === "customers" && <SimpleSetup title="Customers" resource="customers" nameLabel="Customer Name" hasPhone />}
      {tab === "suppliers" && <SimpleSetup title="Suppliers" resource="suppliers" nameLabel="Supplier Name" hasPhone />}
      {tab === "business" && <BusinessNameSetup />}
    </div>
  );
}

function ProductsSetup() {
  const { products, addProduct, deleteProduct } = useData();
  const blank = { name: "", category: "", costPrice: "", sellingPrice: "", stock: "", reorderLevel: "" };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.name) return setError("Product name is required.");
    setSaving(true);
    try {
      await addProduct({
        name: form.name, category: form.category || "General",
        costPrice: Number(form.costPrice) || 0, sellingPrice: Number(form.sellingPrice) || 0,
        stock: Number(form.stock) || 0, reorderLevel: Number(form.reorderLevel) || 0,
      });
      setForm(blank);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="two-col align-top">
      <Panel title="Add Product">
        <form className="form-grid" onSubmit={submit}>
          <Field label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Category"><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
          <Field label="Cost Price"><input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} /></Field>
          <Field label="Selling Price"><input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} /></Field>
          <Field label="Opening Stock"><input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></Field>
          <Field label="Reorder Level"><input type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} /></Field>
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Adding…" : "Add Product"}</button>
        </form>
      </Panel>
      <Panel title="All Products">
        {products.length === 0 ? <Empty text="No products yet." /> : (
          <table className="data-table">
            <thead><tr><th>Name</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td><td className="muted">{p.category}</td>
                  <td className="num">{fmt(p.costPrice)}</td><td className="num">{fmt(p.sellingPrice)}</td><td className="num">{p.stock}</td>
                  <td><button className="icon-btn" onClick={() => deleteProduct(p.id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

function SimpleSetup({ title, resource, nameLabel, hasPhone }) {
  const data = useData();
  const list = data[resource];
  const addFn = data[`add${cap(resource === "branches" ? "Branch" : resource === "customers" ? "Customer" : "Supplier")}`];
  const deleteFn = data[`delete${cap(resource === "branches" ? "Branch" : resource === "customers" ? "Customer" : "Supplier")}`];
  const [form, setForm] = useState({ name: "", phone: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!form.name) return setError(`${nameLabel} is required.`);
    setSaving(true);
    try {
      await addFn(hasPhone ? { name: form.name, phone: form.phone } : { name: form.name });
      setForm({ name: "", phone: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="two-col align-top">
      <Panel title={`Add ${title.slice(0, -1)}`}>
        <form className="form-grid" onSubmit={submit}>
          <Field label={nameLabel}><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          {hasPhone && <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>}
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Adding…" : "Add"}</button>
        </form>
      </Panel>
      <Panel title={`All ${title}`}>
        {list.length === 0 ? <Empty text={`No ${title.toLowerCase()} yet.`} /> : (
          <table className="data-table">
            <thead><tr><th>{nameLabel}</th>{hasPhone && <th>Phone</th>}<th></th></tr></thead>
            <tbody>
              {list.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  {hasPhone && <td className="muted">{item.phone || "—"}</td>}
                  <td><button className="icon-btn" onClick={() => deleteFn(item.id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

const THEMES = [
  { id: "ledger", label: "Ledger Green", swatch: "#2E8B6F" },
  { id: "ocean", label: "Ocean Blue", swatch: "#2E7DB8" },
  { id: "sunset", label: "Sunset Amber", swatch: "#C1622B" },
  { id: "orchid", label: "Orchid Purple", swatch: "#7E4FA3" },
  { id: "slate", label: "Slate Mono", swatch: "#4A4A4A" },
];

function BusinessNameSetup() {
  const { config, updateBusinessName, updateTheme } = useData();
  const [name, setName] = useState(config?.businessName || "");
  const [saving, setSaving] = useState(false);
  const [themeSaving, setThemeSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try { await updateBusinessName(name); } finally { setSaving(false); }
  }

  async function pickTheme(id) {
    if (id === config?.theme || themeSaving) return;
    setThemeSaving(true);
    try { await updateTheme(id); } finally { setThemeSaving(false); }
  }

  return (
    <div className="two-col align-top">
      <Panel title="Business Name">
        <form className="form-grid" onSubmit={submit}>
          <Field label="Shown on login & sidebar"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </form>
      </Panel>
      <Panel title="Theme">
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 0 }}>Applies for everyone using this system.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-swatch ${config?.theme === t.id ? "selected" : ""}`}
              onClick={() => pickTheme(t.id)}
              disabled={themeSaving}
            >
              <span className="theme-swatch-dot" style={{ background: t.swatch }} />
              {t.label}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

export default function SetupPage() {
  return <RequirePermission moduleId="setup"><SetupInner /></RequirePermission>;
}
