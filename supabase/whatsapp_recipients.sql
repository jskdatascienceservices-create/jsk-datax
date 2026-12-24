-- Who gets the shift report on WhatsApp.
--
-- Run this in the Supabase SQL Editor. Safe to run more than once.
--
-- Phone numbers are stored as E.164 digits without the plus sign (919876543210),
-- which is the form wa.me takes. The app normalises before writing; the check
-- constraint is the backstop, because a wrong number does not fail loudly -- it
-- quietly sends a mill's production figures to a stranger.

create extension if not exists pgcrypto;

create table if not exists public.whatsapp_recipients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  phone text not null,
  role text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint whatsapp_recipients_phone_format check (phone ~ '^91[6-9][0-9]{9}$')
);

-- One person listed once per mill.
create unique index if not exists whatsapp_recipients_company_phone_key
  on public.whatsapp_recipients(company_id, phone);

create index if not exists whatsapp_recipients_company_idx
  on public.whatsapp_recipients(company_id)
  where active;

alter table public.whatsapp_recipients enable row level security;

drop policy if exists "members read own recipients" on public.whatsapp_recipients;
create policy "members read own recipients"
  on public.whatsapp_recipients for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = whatsapp_recipients.company_id
  ));

drop policy if exists "members write own recipients" on public.whatsapp_recipients;
create policy "members write own recipients"
  on public.whatsapp_recipients for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = whatsapp_recipients.company_id
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.company_id = whatsapp_recipients.company_id
  ));
