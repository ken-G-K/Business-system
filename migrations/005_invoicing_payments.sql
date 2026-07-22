-- Run this in your Neon SQL editor if you already ran schema.sql before
-- today. Safe on a fresh database too — schema.sql now includes this.

alter table sales add column if not exists invoiced boolean not null default false;
alter table sales add column if not exists invoiced_at timestamptz;

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null,
  date date not null,
  amount numeric not null,
  method text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_payments_invoice on payments(invoice_id);
