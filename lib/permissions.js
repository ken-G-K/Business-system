// The single source of truth for every page a login can be granted access to.
// Admin accounts always see everything, regardless of this list.
export const MODULES = [
  { id: "dashboard", label: "Dashboard", section: "Overview" },
  { id: "pnl", label: "Profit & Loss", section: "Overview" },
  { id: "balancesheet", label: "Balance Sheet", section: "Overview" },
  { id: "capital", label: "Capital & Drawings", section: "Overview" },
  { id: "cashflow", label: "Cash Flow", section: "Overview" },
  { id: "sales", label: "Sales", section: "Transactions" },
  { id: "quotations", label: "Quotations", section: "Transactions" },
  { id: "dailysales", label: "Daily Sales Report", section: "Transactions" },
  { id: "weeklysales", label: "Weekly Sales Report", section: "Transactions" },
  { id: "purchases", label: "Purchases", section: "Transactions" },
  { id: "expenses", label: "Expenses", section: "Transactions" },
  { id: "inventory", label: "Inventory", section: "Inventory" },
  { id: "dailystock", label: "Daily Stock Report", section: "Inventory" },
  { id: "debtors", label: "Debtors Report", section: "Receivables & Payables" },
  { id: "aging", label: "Customer Aging", section: "Receivables & Payables" },
  { id: "statement", label: "Statement of Account", section: "Receivables & Payables" },
  { id: "creditors", label: "Creditors Report", section: "Receivables & Payables" },
  { id: "topproducts", label: "Top Products", section: "Analysis" },
  { id: "branchperf", label: "Branch Performance", section: "Analysis" },
  { id: "employeesales", label: "Employee Sales", section: "Analysis" },
  { id: "setup", label: "Products & Lists", section: "Setup" },
];

export function canAccess(user, moduleId) {
  if (!user) return false;
  if (user.isAdmin) return true;
  return (user.permissions || []).includes(moduleId);
}
