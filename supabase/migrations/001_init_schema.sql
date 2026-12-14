-- ============================================================================
-- beacode Hub & Studio AI — Complete Supabase Schema + RLS Policies
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  whatsapp text,
  is_admin boolean not null default false,
  max_devices integer not null default 2,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin_user()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin = true
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, display_name, is_admin)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    (lower(coalesce(new.email, '')) = 'zenmatho62@gmail.com')
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();

  -- Link any pre-granted entitlements for this email to the newly created auth user_id
  update public.entitlements
    set user_id = new.id
  where lower(email) = lower(coalesce(new.email, ''))
    and user_id is null;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. STUDIO PACKS (Lifetime All-Access + 6 Account Styles)
create table if not exists public.studio_packs (
  slug text primary key,
  name text not null,
  short_title text not null,
  badge_text text not null default 'STUDIO AI',
  accent_hex text not null default '#E65B1B',
  pack_type text not null check (pack_type in ('lifetime', 'account_pack')),
  price_idr integer not null default 18000,
  original_price_idr integer,
  tagline text not null default '',
  description text not null default '',
  cover_image text not null default '',
  youtube_shorts_url text,
  highlights jsonb not null default '[]'::jsonb,
  lynk_url text not null default 'https://lynk.id/habib.creations',
  lynk_match_key text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. SKILL DOCUMENTS (Sanitized SKILL.md + End-to-End Setup Guides)
create table if not exists public.skill_documents (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  pack_slug text not null, -- 'core-setup', 'global-cinema', or one of the 6 account pack slugs
  title text not null,
  summary text not null default '',
  doc_type text not null check (doc_type in ('setup_guide', 'global_skill', 'account_skill', 'workflow_prompt')),
  version text not null default 'v1.0',
  markdown_content text not null,
  changelog_note text not null default 'Rilis awal',
  is_free_preview boolean not null default false,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_skill_documents_pack_slug on public.skill_documents(pack_slug);

-- 4. SKILL CHANGELOGS (Public Update Log for Lifetime Trust)
create table if not exists public.skill_changelogs (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  pack_slug text not null default 'all',
  title text not null,
  notes text not null,
  published_at timestamptz not null default now()
);

-- 5. ORDERS (Lynk.id Webhooks & Manual Grants)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'lynk',
  ref_id text unique not null,
  customer_name text,
  customer_email text not null,
  customer_phone text,
  product_name text,
  granted_scope text,
  amount_idr integer not null default 0,
  status text not null default 'paid',
  raw_payload jsonb,
  created_at timestamptz not null default now()
);

-- 6. ENTITLEMENTS (Per-User Access Rights: 'all' or 'pack:<slug>')
create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  scope text not null,
  order_id uuid references public.orders(id) on delete set null,
  granted_by text not null default 'webhook',
  is_active boolean not null default true,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_entitlements_email_scope on public.entitlements (lower(email), scope);
create index if not exists idx_entitlements_user_id on public.entitlements (user_id);

-- 7. USER DEVICES & ACCESS LOGS (IP Logging + Device & Session Guard)
create table if not exists public.user_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_hash text not null,
  device_label text,
  last_ip text,
  user_agent text,
  session_token text,
  is_blocked boolean not null default false,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique(user_id, device_hash)
);

create table if not exists public.access_logs (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text,
  action text not null,
  resource_slug text,
  ip_address text,
  device_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_access_logs_user_id on public.access_logs(user_id, created_at desc);

-- 8. SERVICE ORDERS (Jasa Scraping Komentar -> WhatsApp)
create table if not exists public.service_orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null,
  customer_name text not null,
  customer_whatsapp text not null,
  platform text not null check (platform in ('youtube', 'tiktok', 'instagram')),
  target_urls text not null,
  comment_qty integer not null,
  unit_price_idr integer not null,
  estimated_total_idr integer not null,
  notes text,
  status text not null default 'inquiry_wa' check (status in ('inquiry_wa', 'confirmed', 'processing', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- 9. LEGACY LYNK.ID PRODUCTS (14 Active Products Editable in Supabase)
create table if not exists public.legacy_products (
  id text primary key,
  title text not null,
  category_key text not null,
  category text not null,
  sub_type text not null default '',
  tech_badge text not null default '',
  description text not null default '',
  price_idr integer not null default 0,
  original_price_idr integer,
  discount_percent integer,
  badge text,
  image_url text not null default '',
  lynk_url text not null,
  features jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 10. SCHOLARSHIP PROGRAMS (Pijak 2027 & AI Camp 2026 Editable in Supabase)
create table if not exists public.scholarship_programs (
  id text primary key,
  title text not null,
  provider text not null,
  badge text not null default 'Buka',
  status text not null default 'open',
  quota text not null default '',
  deadline_label text not null default '',
  deadline_iso text,
  summary text not null default '',
  mandatory_note text not null default '',
  cta_link text not null,
  details_route text not null,
  banner_image text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.studio_packs enable row level security;
alter table public.skill_documents enable row level security;
alter table public.skill_changelogs enable row level security;
alter table public.orders enable row level security;
alter table public.entitlements enable row level security;
alter table public.user_devices enable row level security;
alter table public.access_logs enable row level security;
alter table public.service_orders enable row level security;
alter table public.legacy_products enable row level security;
alter table public.scholarship_programs enable row level security;

-- Helper function: does current authenticated user have entitlement for a pack_slug?
create or replace function public.has_pack_access(target_pack_slug text)
returns boolean
language sql
security definer
stable
as $$
  select
    public.is_admin_user()
    or exists (
      select 1 from public.entitlements e
      where e.is_active = true
        and e.revoked_at is null
        and (
          e.user_id = auth.uid()
          or lower(e.email) = lower(coalesce(auth.jwt()->>'email', ''))
        )
        and (
          e.scope = 'all'
          or e.scope = 'pack:' || target_pack_slug
          or (target_pack_slug in ('core-setup', 'global-cinema'))
        )
    );
$$;

-- Profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin_user());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin_user());

-- Public catalog read policies
drop policy if exists "studio_packs_public_read" on public.studio_packs;
create policy "studio_packs_public_read" on public.studio_packs
  for select using (is_active = true or public.is_admin_user());

drop policy if exists "studio_packs_admin_write" on public.studio_packs;
create policy "studio_packs_admin_write" on public.studio_packs
  for all using (public.is_admin_user());

drop policy if exists "skill_changelogs_public_read" on public.skill_changelogs;
create policy "skill_changelogs_public_read" on public.skill_changelogs
  for select using (true);

drop policy if exists "skill_changelogs_admin_write" on public.skill_changelogs;
create policy "skill_changelogs_admin_write" on public.skill_changelogs
  for all using (public.is_admin_user());

drop policy if exists "legacy_products_public_read" on public.legacy_products;
create policy "legacy_products_public_read" on public.legacy_products
  for select using (is_active = true or public.is_admin_user());

drop policy if exists "legacy_products_admin_write" on public.legacy_products;
create policy "legacy_products_admin_write" on public.legacy_products
  for all using (public.is_admin_user());

drop policy if exists "scholarship_programs_public_read" on public.scholarship_programs;
create policy "scholarship_programs_public_read" on public.scholarship_programs
  for select using (is_active = true or public.is_admin_user());

drop policy if exists "scholarship_programs_admin_write" on public.scholarship_programs;
create policy "scholarship_programs_admin_write" on public.scholarship_programs
  for all using (public.is_admin_user());

-- Skill documents: gated by free preview OR active entitlement OR admin
drop policy if exists "skill_documents_gated_read" on public.skill_documents;
create policy "skill_documents_gated_read" on public.skill_documents
  for select using (is_free_preview = true or public.has_pack_access(pack_slug));

drop policy if exists "skill_documents_admin_write" on public.skill_documents;
create policy "skill_documents_admin_write" on public.skill_documents
  for all using (public.is_admin_user());

-- Entitlements: own read, admin full
drop policy if exists "entitlements_select_own_or_admin" on public.entitlements;
create policy "entitlements_select_own_or_admin" on public.entitlements
  for select using (
    user_id = auth.uid()
    or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
    or public.is_admin_user()
  );

drop policy if exists "entitlements_admin_write" on public.entitlements;
create policy "entitlements_admin_write" on public.entitlements
  for all using (public.is_admin_user());

-- Orders, devices, access logs, service orders: admin or own where relevant
drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all" on public.orders
  for all using (public.is_admin_user());

drop policy if exists "user_devices_own_or_admin" on public.user_devices;
create policy "user_devices_own_or_admin" on public.user_devices
  for select using (user_id = auth.uid() or public.is_admin_user());

drop policy if exists "user_devices_admin_write" on public.user_devices;
create policy "user_devices_admin_write" on public.user_devices
  for all using (public.is_admin_user());

drop policy if exists "access_logs_admin_read" on public.access_logs;
create policy "access_logs_admin_read" on public.access_logs
  for all using (public.is_admin_user());

drop policy if exists "service_orders_admin_all" on public.service_orders;
create policy "service_orders_admin_all" on public.service_orders
  for all using (public.is_admin_user());
