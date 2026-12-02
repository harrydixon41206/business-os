-- =====================================================================
-- Business OS: database setup (milestone 2)
--
-- Run this ONCE in Supabase: Dashboard → SQL Editor → New query →
-- paste this whole file → Run. Running it again is harmless (it skips
-- anything that already exists, and only adds the starting data to empty
-- tables). Then run 002_grant_server_access.sql.
--
-- Security: every table has Row Level Security turned on with no rules.
-- That means the public ("publishable") key can read or change nothing.
-- Only the secret key, which never leaves your laptop's server code, can.
-- =====================================================================

-- ---------- Tables ----------

-- The business itself. Exactly one row (id is always 1).
create table if not exists business_profile (
  id int primary key default 1 check (id = 1),
  owner_name text not null,
  business_name text not null,
  stage text not null,
  one_liner text not null,
  goal text not null,
  updated_at timestamptz not null default now()
);

create table if not exists objectives (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  measure text not null,
  progress int not null default 0 check (progress between 0 and 100),
  due date,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  status text not null default 'Active' check (status in ('Active', 'Planned', 'Complete')),
  due date,
  lead_agent text check (lead_agent in ('athena', 'hephaestus', 'hermes', 'apollo', 'ares')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort int not null default 0
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects (id) on delete set null,
  title text not null,
  status text not null default 'todo' check (status in ('todo', 'in-progress', 'done')),
  due date,
  -- Shown in "Today" on the dashboard.
  priority boolean not null default false,
  -- Which adviser suggested it, if any.
  proposed_by text check (proposed_by in ('athena', 'hephaestus', 'hermes', 'apollo', 'ares')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists decisions (
  id uuid primary key default gen_random_uuid(),
  decided_on date not null default current_date,
  decision text not null,
  reasoning text,
  created_at timestamptz not null default now()
);

alter table business_profile enable row level security;
alter table objectives enable row level security;
alter table projects enable row level security;
alter table milestones enable row level security;
alter table tasks enable row level security;
alter table decisions enable row level security;

-- ---------- Starting data (only added if the tables are empty) ----------

insert into business_profile (owner_name, business_name, stage, one_liner, goal)
values (
  'Harry',
  'Career Platform',
  'Pre-launch',
  'AI-powered career development for 18–24-year-olds in the UK.',
  '£2,000 monthly operating profit'
)
on conflict (id) do nothing;

do $$
declare
  bos uuid;
begin
  if not exists (select 1 from objectives) then
    insert into objectives (title, measure, progress, sort) values
      ('Make Business OS useful day to day', 'Athena live, with real projects and decisions (milestone 3)', 0, 1),
      ('Finish Business OS core', 'Collective consultations working (milestone 5)', 20, 2),
      ('Reach a sustainable profit', '£2,000 monthly operating profit from the Career Platform', 0, 3);
  end if;

  if not exists (select 1 from projects) then
    insert into projects (name, description, status, lead_agent, sort)
    values ('Business OS', 'The internal business operating system with five AI advisers, built UI-first.', 'Active', 'hephaestus', 1)
    returning id into bos;

    insert into milestones (project_id, title, done, sort) values
      (bos, '0 · Foundations', true, 0),
      (bos, '1 · UI prototype', true, 1),
      (bos, '2 · Data', false, 2),
      (bos, '3 · First live agent (Athena)', false, 3),
      (bos, '4 · All five agents', false, 4),
      (bos, '5 · Collective consultation', false, 5),
      (bos, '6 · Knowledge', false, 6),
      (bos, '7 · Projects and Dashboard (real data)', false, 7),
      (bos, '8 · Intelligence', false, 8);

    insert into projects (name, description, status, sort) values
      ('Career Platform planning', 'Answer the open questions before building the Career Platform.', 'Planned', 2);

    insert into tasks (project_id, title, status, priority) values
      (bos, 'Create the Supabase and Anthropic accounts', 'in-progress', true),
      (bos, 'Set up the database and load real data', 'in-progress', true),
      (bos, 'Connect Athena to Claude', 'todo', true),
      (bos, 'Set up GitHub for backup', 'todo', false),
      (bos, 'Decide the monthly AI and hosting budget', 'todo', false),
      (bos, 'Confirm the consultation protocol', 'todo', false),
      (bos, 'Decide whether advisers can search the web', 'todo', false),
      (bos, 'Add sign-in before putting Business OS online', 'todo', false);

    insert into tasks (project_id, title, status)
    select id, t.title, 'todo'
    from projects, (values
      ('Define the differentiator versus free tools'),
      ('Decide B2C pricing, trial and usage limits'),
      ('Choose a low-effort acquisition channel'),
      ('Check evidence sources and licences (ONS, National Careers Service)'),
      ('Decide the legal structure (sole trader or Ltd)'),
      ('Decide data location, retention and where AI processing happens'),
      ('Write a policy for handling concerning disclosures')
    ) as t(title)
    where projects.name = 'Career Platform planning';
  end if;

  if not exists (select 1 from decisions) then
    insert into decisions (decided_on, decision) values
      ('2026-12-01', 'Build Business OS first as an internal tool; use it to help create the Career Platform'),
      ('2026-12-01', 'Build Business OS UI-first: a clickable prototype with sample data before the backend and AI'),
      ('2026-12-01', 'Career Platform: B2C first, B2B later'),
      ('2026-12-01', 'Career Platform initial audience: 18–24'),
      ('2026-12-01', 'Career Platform v1 features: career discovery, CV tailoring, job ideas'),
      ('2026-12-01', 'Career Platform: website first, native app later'),
      ('2026-12-01', 'Agents propose actions; the user approves'),
      ('2026-12-01', 'Visual direction: abstract minimal, inspired by Google Pixel / Material You'),
      ('2026-12-01', '"Ask all five about this" escalation from one-to-one chats, with the idea anonymised in the brief'),
      ('2026-12-02', 'Use Business OS to help build Business OS: milestones 2 and 3 next'),
      ('2026-12-02', 'Athena is the first live agent'),
      ('2026-12-02', 'Laptop only at first; no sign-in until Business OS goes online'),
      ('2026-12-02', 'Anthropic API spending limit: £5/month to start');
  end if;
end $$;
