-- ============================================================================
-- Role Grants for Supabase API (PostgREST: anon, authenticated, service_role)
-- Required when tables are created via psql migration instead of Dashboard UI.
-- All row-level access remains strictly enforced by RLS policies in 001_init_schema.sql.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Service role (backend / webhooks / sync script / admin API)
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Anon role (public visitors: read-only on public tables & free preview skills; RLS enforces rows)
grant select on
  public.studio_packs,
  public.skill_documents,
  public.skill_changelogs,
  public.legacy_products,
  public.scholarship_programs
to anon;

-- Authenticated role (logged-in members & admin; RLS enforces own rows / entitlements / admin)
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin_user() to anon, authenticated;
grant execute on function public.has_pack_access(text) to anon, authenticated;

-- Ensure future tables/sequences also get service_role access automatically
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
