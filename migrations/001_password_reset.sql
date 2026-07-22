-- Run this in your Neon (or other Postgres) SQL editor if you already ran
-- schema.sql before. It's safe to run even on a brand-new database too —
-- schema.sql now includes these same statements.

alter table users add column if not exists email text;

create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_resets_user on password_resets(user_id);
