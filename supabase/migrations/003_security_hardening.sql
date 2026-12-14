-- ============================================================================
-- 003_security_hardening.sql
-- Deep Cybersecurity Hardening:
-- 1. Prevent privilege escalation on public.profiles (trigger + strict RBAC)
-- 2. Revoke unnecessary write grants from anon & authenticated roles
-- 3. Add account suspension + forced password change flags
-- 4. Add salted IP hash columns & admin audit trail
-- 5. Add distributed Postgres rate limiter RPC
-- ============================================================================

-- 1. Harden profiles columns
alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists must_change_password boolean not null default false;

-- Trigger preventing ANY non-admin / non-service_role user from mutating privileged columns
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
as $$
declare
  jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  -- Allow superuser/postgres/service_role direct operations
  if current_user in ('postgres', 'service_role', 'supabase_admin') or jwt_role = 'service_role' then
    return new;
  end if;

  -- Block self-escalation on privileged fields for normal authenticated callers
  if new.is_admin is distinct from old.is_admin
     or new.max_devices is distinct from old.max_devices
     or new.is_suspended is distinct from old.is_suspended
     or new.email is distinct from old.email
  then
    if not public.is_admin_user() then
      raise exception 'Forbidden: privileged profile fields cannot be modified by non-admin users';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileged_columns on public.profiles;
create trigger trg_protect_profile_privileged_columns
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- 2. Privacy-preserving IP hash columns
alter table public.user_devices
  add column if not exists last_ip_hash text,
  add column if not exists session_nonce text;

alter table public.access_logs
  add column if not exists ip_hash text;

-- 3. Admin Audit Log Table (Immutable Server-Only Security Trail)
create table if not exists public.admin_audit_logs (
  id bigserial primary key,
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text not null,
  action text not null,
  target text,
  details jsonb,
  ip_masked text,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created on public.admin_audit_logs(created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "admin_audit_logs_admin_read" on public.admin_audit_logs;
create policy "admin_audit_logs_admin_read" on public.admin_audit_logs
  for select using (public.is_admin_user());

-- 4. Distributed Rate Limits Table & Atomic Check Function (service_role only)
create table if not exists public.rate_limits (
  bucket_key text primary key,
  hit_count integer not null default 1,
  window_start timestamptz not null default now()
);

alter table public.rate_limits enable row level security;

create or replace function public.check_rate_limit(
  p_bucket_key text,
  p_max_hits integer,
  p_window_seconds integer
)
returns table(allowed boolean, current_hits integer, retry_after_seconds integer)
language plpgsql
security definer
as $$
declare
  v_now timestamptz := now();
  v_row public.rate_limits%rowtype;
  v_elapsed integer;
begin
  -- Periodic opportunistic cleanup of expired buckets (> 24h)
  delete from public.rate_limits where window_start < v_now - interval '24 hours';

  select * into v_row from public.rate_limits where bucket_key = p_bucket_key for update;

  if not found then
    insert into public.rate_limits(bucket_key, hit_count, window_start)
    values (p_bucket_key, 1, v_now);
    return query select true, 1, 0;
    return;
  end if;

  v_elapsed := extract(epoch from (v_now - v_row.window_start))::integer;

  if v_elapsed >= p_window_seconds then
    update public.rate_limits
      set hit_count = 1, window_start = v_now
    where bucket_key = p_bucket_key;
    return query select true, 1, 0;
    return;
  end if;

  if v_row.hit_count >= p_max_hits then
    return query select false, v_row.hit_count, greatest(1, p_window_seconds - v_elapsed);
    return;
  end if;

  update public.rate_limits
    set hit_count = v_row.hit_count + 1
  where bucket_key = p_bucket_key;

  return query select true, v_row.hit_count + 1, 0;
end;
$$;

-- 5. Least-Privilege RBAC Tightening
-- Revoke blanket write privileges from authenticated on all server-managed tables.
-- All mutations go through our CSRF-protected, rate-limited Astro server endpoints (service_role).
revoke insert, update, delete on
  public.studio_packs,
  public.skill_documents,
  public.skill_changelogs,
  public.orders,
  public.entitlements,
  public.user_devices,
  public.access_logs,
  public.service_orders,
  public.legacy_products,
  public.scholarship_programs,
  public.admin_audit_logs,
  public.rate_limits
from anon, authenticated;

-- Also block direct SELECT on sensitive internal tables from authenticated/anon
revoke select on
  public.orders,
  public.access_logs,
  public.service_orders,
  public.admin_audit_logs,
  public.rate_limits
from anon, authenticated;

-- Authenticated users may only update display_name/whatsapp on their own profile (protected by trigger too)
revoke insert, delete on public.profiles from anon, authenticated;
revoke update on public.profiles from anon, authenticated;
grant update (display_name, whatsapp) on public.profiles to authenticated;

-- Restrict rate_limit RPC strictly to service_role
revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Service role retains full backend access
grant all privileges on table public.admin_audit_logs, public.rate_limits to service_role;
grant usage, select on all sequences in schema public to service_role;
