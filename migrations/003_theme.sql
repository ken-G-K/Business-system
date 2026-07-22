-- Run this in your Neon SQL editor if you already ran schema.sql before
-- today. Safe on a fresh database too — schema.sql now includes this.

alter table config add column if not exists theme text not null default 'ledger';
