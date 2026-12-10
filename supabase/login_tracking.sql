-- Login Activity Tracking
-- Run this in Supabase SQL Editor

create extension if not exists pgcrypto;

create table if not exists public.login_activities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null,
  login_at timestamptz not null default now(),
  ip_address text,
  user_agent text
);

create index if not exists login_activities_company_date_idx
  on public.login_activities(company_id, login_at desc);

create index if not exists login_activities_user_date_idx
  on public.login_activities(user_id, login_at desc);

alter table public.login_activities enable row level security;

drop policy if exists "company members can read login activities" on public.login_activities;
create policy "company members can read login activities"
  on public.login_activities for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = login_activities.company_id
  ));

drop policy if exists "system can insert login activities" on public.login_activities;
create policy "system can insert login activities"
  on public.login_activities for insert to authenticated
  with check (true);