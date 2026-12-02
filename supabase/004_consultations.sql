-- =====================================================================
-- Business OS: collective consultations with all five advisers (milestone 5).
--
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Same security as before: RLS on with no rules, so only the secret key
-- (server code on your laptop) can read or write this table.
-- =====================================================================

create table if not exists consultations (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  -- Extra context the founder gave, or the summary from an escalated chat.
  brief text,
  -- Set when the consultation was escalated from a one-to-one chat.
  origin_agent text check (origin_agent in ('athena', 'hephaestus', 'hermes', 'apollo', 'ares')),
  status text not null default 'running' check (status in ('running', 'complete', 'failed')),
  stage text not null default 'positions' check (stage in ('positions', 'cross-examination', 'synthesis', 'done')),
  -- What context the advisers were given, in a sentence.
  context_summary text,
  -- Each stage's results, stored as JSON.
  positions jsonb not null default '[]',
  challenges jsonb not null default '[]',
  responses jsonb not null default '[]',
  synthesis jsonb,
  error text,
  cost_usd numeric(10, 6) not null default 0,
  -- The decision recorded from this consultation, if any.
  decision_id uuid references decisions (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists consultations_created_idx on consultations (created_at desc);

alter table consultations enable row level security;

grant select, insert, update, delete on consultations to service_role;
