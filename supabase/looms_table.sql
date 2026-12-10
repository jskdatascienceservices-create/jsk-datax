-- Looms Table
-- Run this in Supabase SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.looms (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  loom_number text not null,
  target_per_shift numeric not null default 500,
  created_at timestamptz not null default now(),
  unique (company_id, loom_number)
);

create index if not exists looms_company_idx
  on public.looms(company_id);

alter table public.looms enable row level security;

drop policy if exists "company members can read looms" on public.looms;
create policy "company members can read looms"
  on public.looms for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ));

drop policy if exists "company members can write looms" on public.looms;
create policy "company members can write looms"
  on public.looms for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ));