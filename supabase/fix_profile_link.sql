-- Fix profile link: connect your auth user to your company
-- Run this in Supabase SQL Editor

-- 1. Find your user ID (run this first to get the UUID)
-- select id, email from auth.users where email = 'YOUR_EMAIL';

-- 2. Find your company ID (run this first to get the UUID)
-- select id, name from public.companies where name = 'Khudriya Textile';

-- 3. Then replace the UUIDs below and run:
-- UPDATE public.profiles
-- SET company_id = 'COMPANY_UUID_HERE'
-- WHERE id = 'USER_UUID_HERE';

-- 4. If no profile exists, create it:
-- INSERT INTO public.profiles (id, company_id, full_name, email)
-- VALUES ('USER_UUID_HERE', 'COMPANY_UUID_HERE', 'Your Name', 'your@email.com')
-- ON CONFLICT (id) DO UPDATE SET company_id = 'COMPANY_UUID_HERE';

-- Quick one-liner (replace both UUIDs):
-- UPDATE public.profiles SET company_id = '76a42a96-6139-42e0-b466-1e66e899b71a' WHERE id = (SELECT id FROM auth.users WHERE email = 'your@email.com');