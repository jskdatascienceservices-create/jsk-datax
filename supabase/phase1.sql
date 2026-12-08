-- Loomvex Phase 1 schema
-- Run this once in the Supabase SQL Editor before using Handover, Quality, and Alert resolution.
-- The operations and ROI pages also work with the existing companies, production, and inventory tables.

create extension if not exists pgcrypto;

create table if not exists public.shift_handovers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  shift_date date not null default current_date,
  shift text not null check (shift in ('morning', 'afternoon', 'night')),
  submitted_by uuid references auth.users(id) on delete set null,
  production_meters numeric not null default 0,
  defect_meters numeric not null default 0,
  stopped_looms integer not null default 0,
  stoppage_reason text,
  material_shortage text,
  maintenance_issue text,
  notes text,
  status text not null default 'submitted' check (status in ('submitted', 'acknowledged')),
  acknowledged_by uuid references auth.users(id) on delete set null,
  acknowledged_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, shift_date, shift)
);

create index if not exists shift_handovers_company_date_idx
  on public.shift_handovers(company_id, shift_date desc);

create table if not exists public.quality_defects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  defect_date date not null default current_date,
  shift text not null check (shift in ('morning', 'afternoon', 'night')),
  loom text not null,
  defect_meters numeric not null default 0,
  defect_type text not null,
  root_cause text,
  corrective_action text,
  status text not null default 'open' check (status in ('open', 'investigating', 'closed')),
  notes text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists quality_defects_company_date_idx
  on public.quality_defects(company_id, defect_date desc);

create table if not exists public.operational_alerts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  alert_key text not null,
  alert_type text not null,
  severity text not null check (severity in ('info', 'warning', 'critical')),
  title text not null,
  message text not null,
  recommended_action text,
  related_loom text,
  related_item text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  resolution_note text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (company_id, alert_key)
);

create index if not exists operational_alerts_company_status_idx
  on public.operational_alerts(company_id, status, created_at desc);

alter table public.shift_handovers enable row level security;
alter table public.quality_defects enable row level security;
alter table public.operational_alerts enable row level security;

drop policy if exists "company members can read shift handovers" on public.shift_handovers;
create policy "company members can read shift handovers"
  on public.shift_handovers for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = shift_handovers.company_id
  ));

drop policy if exists "company members can write shift handovers" on public.shift_handovers;
create policy "company members can write shift handovers"
  on public.shift_handovers for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = shift_handovers.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = shift_handovers.company_id
  ));

drop policy if exists "company members can read quality defects" on public.quality_defects;
create policy "company members can read quality defects"
  on public.quality_defects for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = quality_defects.company_id
  ));

drop policy if exists "company members can write quality defects" on public.quality_defects;
create policy "company members can write quality defects"
  on public.quality_defects for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = quality_defects.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = quality_defects.company_id
  ));

drop policy if exists "company members can read operational alerts" on public.operational_alerts;
create policy "company members can read operational alerts"
  on public.operational_alerts for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = operational_alerts.company_id
  ));

drop policy if exists "company members can write operational alerts" on public.operational_alerts;
create policy "company members can write operational alerts"
  on public.operational_alerts for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = operational_alerts.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = operational_alerts.company_id
  ));
