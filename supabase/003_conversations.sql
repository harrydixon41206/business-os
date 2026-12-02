-- =====================================================================
-- Business OS: saved conversations with the advisers (milestone 3).
--
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Same security as before: RLS on with no rules, so only the secret key
-- (server code on your laptop) can read or write these tables.
-- =====================================================================

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  agent text not null check (agent in ('athena', 'hephaestus', 'hermes', 'apollo', 'ares')),
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  -- Usage and cost, recorded on the adviser's replies.
  model text,
  input_tokens int,
  cache_read_tokens int,
  cache_write_tokens int,
  output_tokens int,
  cost_usd numeric(10, 6),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on messages (conversation_id, created_at);
create index if not exists conversations_agent_idx on conversations (agent, created_at desc);

alter table conversations enable row level security;
alter table messages enable row level security;

-- New projects need this explicitly (see 002). Safe to run again.
grant select, insert, update, delete on conversations, messages to service_role;
