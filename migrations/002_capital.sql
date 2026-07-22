-- Run this in your Neon (or other Postgres) SQL editor if you already ran
-- schema.sql before today. Safe to run on a brand-new database too —
-- schema.sql now includes this same statement.

create table if not exists capital_entries (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  type text not null check (type in ('contribution', 'drawing')),
  amount numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_capital_entries_date on capital_entries(date);
