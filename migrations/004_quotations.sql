-- Run this in your Neon SQL editor if you already ran schema.sql before
-- today. Safe on a fresh database too — schema.sql now includes this.

alter table sales add column if not exists invoice_id uuid not null default gen_random_uuid();
alter table sales add column if not exists quotation_id uuid;

create table if not exists quotations (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  branch_id uuid references branches(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  customer_phone text,
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Approved', 'Rejected')),
  notes text,
  invoice_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references quotations(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  qty integer not null,
  unit_price numeric not null
);
create index if not exists idx_quotation_items_quotation on quotation_items(quotation_id);
