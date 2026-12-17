-- Paste this into the Supabase SQL Editor any time you want to check that no
-- table is readable across companies.
--
-- The check that MATTERS is this one, not `rowsecurity` in pg_tables.
-- `rowsecurity = true` only means RLS is switched on; it says nothing about
-- whether the policies restrict anything. A policy whose condition is `true`
-- sitting beside a scoped one wins, because Postgres combines policies with OR.
--
-- PASS = no row has using_condition = true, except
--        "signed in users create a company" (INSERT), which must stay open so
--        signup can create a company before the profile points at it.

select tablename,
       policyname,
       cmd,
       qual::text as using_condition
  from pg_policies
 where schemaname = 'public'
 order by tablename, policyname;
