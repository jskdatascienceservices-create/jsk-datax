-- Fix: every user could see every company's data.
--
-- The tables below each carried a leftover "Allow all" / "Auth all" policy whose
-- condition is literally `true`. Postgres combines policies with OR, so an open
-- policy beats a scoped one sitting next to it. Enabling RLS was not enough --
-- the open policies had to go.
--
-- This script drops every policy on the affected tables by name and rebuilds
-- them, so the end state is the same no matter what was there before.
--
-- Run the whole file in the Supabase SQL Editor. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- 1. Drop the open policies, and the scoped ones we are about to recreate.
-- ---------------------------------------------------------------------------
drop policy if exists "Allow all companies"   on public.companies;
drop policy if exists "Auth select companies" on public.companies;
drop policy if exists "Auth insert companies" on public.companies;
drop policy if exists "Auth update companies" on public.companies;
drop policy if exists "Auth delete companies" on public.companies;
drop policy if exists "company members can read"  on public.companies;
drop policy if exists "company members can write" on public.companies;
drop policy if exists "members can read their company"      on public.companies;
drop policy if exists "members can update their company"    on public.companies;
drop policy if exists "signed in users can create a company" on public.companies;

drop policy if exists "Allow all production" on public.production;
drop policy if exists "Auth all production"  on public.production;
drop policy if exists "company members can read production"  on public.production;
drop policy if exists "company members can write production" on public.production;

drop policy if exists "Allow all inventory" on public.inventory;
drop policy if exists "Auth all inventory"  on public.inventory;
drop policy if exists "company members can read inventory"  on public.inventory;
drop policy if exists "company members can write inventory" on public.inventory;

drop policy if exists "Allow all looms" on public.looms;
drop policy if exists "Auth all looms"  on public.looms;
drop policy if exists "company members can read looms"  on public.looms;
drop policy if exists "company members can write looms" on public.looms;

drop policy if exists "Auth all subscriptions" on public.subscriptions;
drop policy if exists "company members can read their subscription" on public.subscriptions;

-- ---------------------------------------------------------------------------
-- 2. Make sure RLS is on. Without this, policies are ignored entirely.
-- ---------------------------------------------------------------------------
alter table public.companies     enable row level security;
alter table public.production    enable row level security;
alter table public.inventory     enable row level security;
alter table public.looms         enable row level security;
alter table public.subscriptions enable row level security;

-- ---------------------------------------------------------------------------
-- 3. companies
-- ---------------------------------------------------------------------------
create policy "members read own company"
  on public.companies for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ));

create policy "members update own company"
  on public.companies for update to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ));

-- Signup creates the company before the profile can point at it, so this one
-- cannot be checked against profiles. A signed-in user may create a company;
-- they still cannot read any company but their own.
create policy "signed in users create a company"
  on public.companies for insert to authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- 4. production (CSV uploads) -- this table had NO scoped policy at all.
-- ---------------------------------------------------------------------------
create policy "members read own production"
  on public.production for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production.company_id
  ));

create policy "members write own production"
  on public.production for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production.company_id
  ));

-- ---------------------------------------------------------------------------
-- 5. inventory
-- ---------------------------------------------------------------------------
create policy "members read own inventory"
  on public.inventory for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = inventory.company_id
  ));

create policy "members write own inventory"
  on public.inventory for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = inventory.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = inventory.company_id
  ));

-- ---------------------------------------------------------------------------
-- 6. looms
-- ---------------------------------------------------------------------------
create policy "members read own looms"
  on public.looms for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ));

create policy "members write own looms"
  on public.looms for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = looms.company_id
  ));

-- ---------------------------------------------------------------------------
-- 7. subscriptions -- READ ONLY for customers.
--
-- Deliberately no insert/update/delete policy. "Auth all subscriptions" let any
-- logged-in user insert their own active Advance plan and never pay for it.
-- Plans are written only by /api/payments/verify using the service role key,
-- which bypasses RLS.
-- ---------------------------------------------------------------------------
create policy "members read own subscription"
  on public.subscriptions for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = subscriptions.company_id
  ));

alter table public.subscriptions add column if not exists razorpay_order_id text;
alter table public.subscriptions add column if not exists razorpay_payment_id text;

create unique index if not exists subscriptions_payment_id_key
  on public.subscriptions(razorpay_payment_id)
  where razorpay_payment_id is not null;
