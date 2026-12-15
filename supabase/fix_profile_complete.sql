-- Complete Profile Fix - Run this in Supabase SQL Editor
-- This creates the profiles table if missing and links your user to your company

-- Step 1: Create profiles table if it doesn't exist
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- RLS: Users can read/update their own profile
drop policy if exists "users can read own profile" on public.profiles;
create policy "users can read own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Step 2: Find your user and company (RUN THESE FIRST TO GET UUIDs)
-- select id, email from auth.users where email = 'YOUR_EMAIL_HERE';
-- select id, name from public.companies where name = 'Khudriya Textile';

-- Step 3: REPLACE THE UUIDs BELOW WITH YOUR ACTUAL VALUES
-- Your user UUID from auth.users (e.g., '12345678-1234-1234-1234-123456789012')
-- Your company UUID from companies (e.g., '87654321-4321-4321-4321-210987654321')

-- Example (replace with your actual UUIDs):
-- UPDATE public.profiles
-- SET company_id = '87654321-4321-4321-4321-210987654321'
-- WHERE id = '12345678-1234-1234-1234-123456789012';

-- Step 4: If no profile exists, create it (replace UUIDs):
-- INSERT INTO public.profiles (id, company_id, full_name, email)
-- VALUES ('12345678-1234-1234-1234-123456789012', '87654321-4321-4321-4321-210987654321', 'Your Name', 'your@email.com')
-- ON CONFLICT (id) DO UPDATE SET company_id = '87654321-4321-4321-4321-210987654321';

-- Step 5: Quick one-liner using email (replace YOUR_EMAIL and COMPANY_NAME):
-- UPDATE public.profiles
-- SET company_id = (select id from public.companies where name = 'Khudriya Textile')
-- WHERE id = (select id from auth.users where email = 'YOUR_EMAIL');

-- Step 6: Verify the fix
-- select p.id, p.email, p.company_id, c.name as company_name
-- from public.profiles p
-- left join public.companies c on p.company_id = c.id
-- where p.id = (select id from auth.users where email = 'YOUR_EMAIL');

-- Step 7: Test RLS access (should return data now)
-- select * from public.looms;
-- select * from public.production_entries;
-- select * from public.inventory;