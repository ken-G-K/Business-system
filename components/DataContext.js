"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const DataContext = createContext(null);

async function jsonFetch(url, options) {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}

export function DataProvider({ user, config: initialConfig, children }) {
  const [config, setConfig] = useState(initialConfig);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [capitalEntries, setCapitalEntries] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [users, setUsers] = useState([]);
  const [staffNames, setStaffNames] = useState([]);
  const [toast, setToast] = useState("");

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const refreshAll = useCallback(async () => {
    const [p, b, c, s, sl, pu, ex, sn, ce, qt] = await Promise.all([
      jsonFetch("/api/products"),
      jsonFetch("/api/branches"),
      jsonFetch("/api/customers"),
      jsonFetch("/api/suppliers"),
      jsonFetch("/api/sales"),
      jsonFetch("/api/purchases"),
      jsonFetch("/api/expenses"),
      jsonFetch("/api/staff-names"),
      jsonFetch("/api/capital"),
      jsonFetch("/api/quotations"),
    ]);
    setProducts(p); setBranches(b); setCustomers(c); setSuppliers(s);
    setSales(sl); setPurchases(pu); setExpenses(ex); setStaffNames(sn); setCapitalEntries(ce); setQuotations(qt);
    if (user.isAdmin) {
      const u = await jsonFetch("/api/users");
      setUsers(u);
    }
  }, [user.isAdmin]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", config?.theme || "ledger");
  }, [config?.theme]);

  useEffect(() => {
    refreshAll().finally(() => setLoading(false));
  }, [refreshAll]);

  const value = {
    user, config, loading,
    products, branches, customers, suppliers, sales, purchases, expenses, users, staffNames, capitalEntries, quotations,
    toast, notify,
    refreshAll,

    async addProduct(data) { const row = await jsonFetch("/api/products", { method: "POST", body: JSON.stringify(data) }); setProducts((p) => [...p, row].sort((a, b) => a.name.localeCompare(b.name))); notify("Product added."); return row; },
    async deleteProduct(id) { await jsonFetch(`/api/products/${id}`, { method: "DELETE" }); setProducts((p) => p.filter((x) => x.id !== id)); },

    async addBranch(data) { const row = await jsonFetch("/api/branches", { method: "POST", body: JSON.stringify(data) }); setBranches((p) => [...p, row]); notify("Branch added."); return row; },
    async deleteBranch(id) { await jsonFetch(`/api/branches/${id}`, { method: "DELETE" }); setBranches((p) => p.filter((x) => x.id !== id)); },

    async addCustomer(data) { const row = await jsonFetch("/api/customers", { method: "POST", body: JSON.stringify(data) }); setCustomers((p) => [...p, row]); notify("Customer added."); return row; },
    async deleteCustomer(id) { await jsonFetch(`/api/customers/${id}`, { method: "DELETE" }); setCustomers((p) => p.filter((x) => x.id !== id)); },

    async addSupplier(data) { const row = await jsonFetch("/api/suppliers", { method: "POST", body: JSON.stringify(data) }); setSuppliers((p) => [...p, row]); notify("Supplier added."); return row; },
    async deleteSupplier(id) { await jsonFetch(`/api/suppliers/${id}`, { method: "DELETE" }); setSuppliers((p) => p.filter((x) => x.id !== id)); },

    async addSale(data) {
      const row = await jsonFetch("/api/sales", { method: "POST", body: JSON.stringify(data) });
      setSales((p) => [row, ...p]);
      setProducts((p) => p.map((pr) => pr.id === row.productId ? { ...pr, stock: pr.stock - row.qty } : pr));
      notify("Sale recorded.");
      return row;
    },
    async markReceiptSent(id) {
      const row = await jsonFetch(`/api/sales/${id}`, { method: "PATCH", body: JSON.stringify({ receiptSent: true }) });
      setSales((p) => p.map((s) => s.id === id ? row : s));
    },
    async deleteSale(id) {
      const sale = sales.find((s) => s.id === id);
      await jsonFetch(`/api/sales/${id}`, { method: "DELETE" });
      setSales((p) => p.filter((s) => s.id !== id));
      if (sale) setProducts((p) => p.map((pr) => pr.id === sale.productId ? { ...pr, stock: pr.stock + sale.qty } : pr));
    },

    async addPurchase(data) {
      const row = await jsonFetch("/api/purchases", { method: "POST", body: JSON.stringify(data) });
      setPurchases((p) => [row, ...p]);
      setProducts((p) => p.map((pr) => pr.id === row.productId ? { ...pr, stock: pr.stock + row.qty } : pr));
      notify("Purchase recorded — stock updated.");
      return row;
    },
    async deletePurchase(id) {
      const purchase = purchases.find((p) => p.id === id);
      await jsonFetch(`/api/purchases/${id}`, { method: "DELETE" });
      setPurchases((p) => p.filter((x) => x.id !== id));
      if (purchase) setProducts((p) => p.map((pr) => pr.id === purchase.productId ? { ...pr, stock: pr.stock - purchase.qty } : pr));
    },

    async addExpense(data) { const row = await jsonFetch("/api/expenses", { method: "POST", body: JSON.stringify(data) }); setExpenses((p) => [row, ...p]); notify("Expense recorded."); return row; },
    async deleteExpense(id) { await jsonFetch(`/api/expenses/${id}`, { method: "DELETE" }); setExpenses((p) => p.filter((x) => x.id !== id)); },

    async addCapitalEntry(data) { const row = await jsonFetch("/api/capital", { method: "POST", body: JSON.stringify(data) }); setCapitalEntries((p) => [row, ...p]); notify(data.type === "contribution" ? "Contribution recorded." : "Drawing recorded."); return row; },
    async deleteCapitalEntry(id) { await jsonFetch(`/api/capital/${id}`, { method: "DELETE" }); setCapitalEntries((p) => p.filter((x) => x.id !== id)); },

    async addQuotation(data) { const row = await jsonFetch("/api/quotations", { method: "POST", body: JSON.stringify(data) }); setQuotations((p) => [row, ...p]); notify("Quotation created."); return row; },
    async editQuotation(id, data) { const row = await jsonFetch(`/api/quotations/${id}`, { method: "PATCH", body: JSON.stringify(data) }); setQuotations((p) => p.map((q) => q.id === id ? row : q)); notify("Quotation updated."); return row; },
    async updateQuotationStatus(id, status) { const row = await jsonFetch(`/api/quotations/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }); setQuotations((p) => p.map((q) => q.id === id ? row : q)); notify(`Quotation marked ${status}.`); return row; },
    async deleteQuotation(id) { await jsonFetch(`/api/quotations/${id}`, { method: "DELETE" }); setQuotations((p) => p.filter((x) => x.id !== id)); },
    async approveQuotation(id) {
      const result = await jsonFetch(`/api/quotations/${id}/approve`, { method: "POST" });
      setQuotations((p) => p.map((q) => q.id === id ? result.quotation : q));
      setSales((p) => [...result.sales, ...p]);
      setProducts((p) => p.map((pr) => {
        const sold = result.sales.filter((s) => s.productId === pr.id).reduce((sum, s) => sum + Number(s.qty), 0);
        return sold ? { ...pr, stock: pr.stock - sold } : pr;
      }));
      notify("Quotation approved — recorded as a confirmed sale.");
      return result;
    },
    async confirmInvoice(invoiceId) {
      const updatedSales = await jsonFetch(`/api/invoice/${invoiceId}/confirm`, { method: "POST" });
      setSales((p) => p.map((s) => updatedSales.find((u) => u.id === s.id) || s));
      notify("Confirmed as an invoice.");
      return updatedSales;
    },
    async addPayment(invoiceId, data) {
      const result = await jsonFetch(`/api/invoice/${invoiceId}/payments`, { method: "POST", body: JSON.stringify(data) });
      setSales((p) => p.map((s) => result.sales.find((u) => u.id === s.id) || s));
      notify("Payment recorded.");
      return result;
    },

    async addUser(data) { const row = await jsonFetch("/api/users", { method: "POST", body: JSON.stringify(data) }); setUsers((p) => [...p, row]); notify("Staff account created."); return row; },
    async updateUser(id, data) { const row = await jsonFetch(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }); setUsers((p) => p.map((u) => u.id === id ? row : u)); notify("Staff account updated."); return row; },
    async deleteUser(id) { await jsonFetch(`/api/users/${id}`, { method: "DELETE" }); setUsers((p) => p.filter((x) => x.id !== id)); },

    async updateBusinessName(name) {
      const row = await jsonFetch("/api/config", { method: "PATCH", body: JSON.stringify({ businessName: name }) });
      setConfig(row);
      notify("Business name updated.");
    },
    async updateTheme(theme) {
      const row = await jsonFetch("/api/config", { method: "PATCH", body: JSON.stringify({ theme }) });
      setConfig(row);
      notify("Theme updated.");
    },
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
