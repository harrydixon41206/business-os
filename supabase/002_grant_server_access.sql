-- =====================================================================
-- Business OS: let the server (secret key) use the tables.
--
-- New Supabase projects don't give API roles access to tables created in
-- SQL until it's granted. This grants it to the secret key's role
-- ("service_role") only. The public key still has no access.
--
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- =====================================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Tables added in future get the same access automatically.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
