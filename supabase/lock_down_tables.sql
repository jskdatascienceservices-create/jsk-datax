-- Row Level Security for the tables that were created in the Supabase dashboard
-- and so have no policy file in this repo: companies, production, inventory,
-- subscriptions.
--
-- Run this in the Supabase SQL Editor. It is safe to run more than once.
--
-- Why this matters: without RLS, the anon key shipped to every browser can read
-- and write every row in these tables. For `subscriptions` that means a customer
-- could insert their own active Advance plan and never pay for it.

-- ---------------------------------------------------------------------------
-- companies: a member may read and edit their own company, nothing else.
-- ---------------------------------------------------------------------------
alter table public.companies enable row level security;

drop policy if exists "members can read their company" on public.companies;
create policy "members can read their company"
  on public.companies for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ));

drop policy if exists "members can update their company" on public.companies;
create policy "members can update their company"
  on public.companies for update to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = companies.id
  ));

-- Signing up creates a company before the profile points at it, so the insert
-- cannot be checked against profiles. It is restricted to signed-in users.
drop policy if exists "signed in users can create a company" on public.companies;
create policy "signed in users can create a company"
  on public.companies for insert to authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- production: the CSV upload table. Same rule as production_entries.
-- ---------------------------------------------------------------------------
alter table public.production enable row level security;

drop policy if exists "company members can read production" on public.production;
create policy "company members can read production"
  on public.production for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = production.company_id
  ));

drop policy if exists "company members can write production" on public.production;
create policy "company members can write production"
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
-- inventory
-- ---------------------------------------------------------------------------
alter table public.inventory enable row level security;

drop policy if exists "company members can read inventory" on public.inventory;
create policy "company members can read inventory"
  on public.inventory for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = inventory.company_id
  ));

drop policy if exists "company members can write inventory" on public.inventory;
create policy "company members can write inventory"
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
-- subscriptions: READ ONLY for customers.
--
-- There is deliberately no insert, update or delete policy. Plans are written
-- only by /api/payments/verify using SUPABASE_SERVICE_ROLE_KEY, which bypasses
-- RLS. Any write attempted with the browser's anon key fails.
-- ---------------------------------------------------------------------------
-- The verify route records which Razorpay payment bought the plan, so a refund
-- can be traced and a replay refused. Add the columns if they are missing.
alter table public.subscriptions add column if not exists razorpay_order_id text;
alter table public.subscriptions add column if not exists razorpay_payment_id text;

alter table public.subscriptions enable row level security;

drop policy if exists "company members can read their subscription" on public.subscriptions;
create policy "company members can read their subscription"
  on public.subscriptions for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = subscriptions.company_id
  ));

-- Remove any permissive policy an earlier setup may have left behind.
drop policy if exists "Enable all for authenticated" on public.subscriptions;
drop policy if exists "Enable insert for authenticated users only" on public.subscriptions;
drop policy if exists "Enable read access for all users" on public.subscriptions;
drop policy if exists "company members can write subscriptions" on public.subscriptions;

-- One payment can activate one subscription, enforced by the database as well
-- as by the replay check in the verify route.
create unique index if not exists subscriptions_payment_id_key
  on public.subscriptions(razorpay_payment_id)
  where razorpay_payment_id is not null;

-- ---------------------------------------------------------------------------
-- Check the result: every table below should report rowsecurity = true.
-- ---------------------------------------------------------------------------
-- select tablename, rowsecurity
--   from pg_tables
--  where schemaname = 'public'
--  order by tablename;
