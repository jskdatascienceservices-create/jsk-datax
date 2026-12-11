-- Production Entries Table for Setup Page
-- Run this in Supabase SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.production_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  production_date date not null default current_date,
  shift text not null check (shift in ('morning', 'afternoon', 'night')),
  loom_number text not null,
  target_production numeric not null default 0,
  actual_production numeric not null default 0,
  defect_meters numeric not null default 0,
  price_per_metre numeric not null default 0,
  revenue numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists production_entries_company_date_idx
  on public.production_entries(company_id, production_date desc);

alter table public.production_entries enable row level security;

drop policy if exists "company members can read production entries" on public.production_entries;
create policy "company members can read production entries"
  on public.production_entries for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production_entries.company_id
  ));

drop policy if exists "company members can write production entries" on public.production_entries;
create policy "company members can write production entries"
  on public.production_entries for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production_entries.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production_entries.company_id
  ));