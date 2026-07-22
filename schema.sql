-- Business Reporting System — database schema
-- Run this once against your Postgres database before first use.

create extension if not exists "pgcrypto";

create table if not exists config (
  id int primary key default 1,
  business_name text not null default 'My Business',
  constraint single_row check (id = 1)
);
insert into config (id, business_name) values (1, 'My Business') on conflict (id) do nothing;

create table if not exists branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  username text not null unique,
  email text,
  password_hash text not null,
  is_admin boolean not null default false,
  permissions text[] not null default '{}',
  branch_id uuid references branches(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_password_resets_user on password_resets(user_id);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default 'General',
  cost_price numeric not null default 0,
  selling_price numeric not null default 0,
  stock integer not null default 0,
  reorder_level integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  branch_id uuid references branches(id) on delete set null,
  product_id uuid references products(id) on delete set null,
  qty integer not null,
  unit_price numeric not null,
  cost_price numeric not null,
  total numeric not null,
  cost_total numeric not null,
  profit numeric not null,
  payment_status text not null,
  amount_paid numeric not null default 0,
  outstanding numeric not null default 0,
  customer_id uuid references customers(id) on delete set null,
  customer_phone text,
  salesperson_id uuid references users(id) on delete set null,
  notes text,
  receipt_sent boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  supplier_id uuid references suppliers(id) on delete set null,
  product_id uuid references products(id) on delete set null,
  qty integer not null,
  unit_cost numeric not null,
  total numeric not null,
  amount_paid numeric not null default 0,
  outstanding numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  branch_id uuid references branches(id) on delete set null,
  category text not null,
  amount numeric not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_date on sales(date);
create index if not exists idx_purchases_date on purchases(date);
create index if not exists idx_expenses_date on expenses(date);
