-- Move any subscription still on the retired "advance" tier onto "pro".
--
-- Run this in the Supabase SQL Editor. Safe to run more than once.
--
-- Why move rather than delete: the app no longer knows what "advance" means,
-- so such a row reads as an active subscription that unlocks nothing — the
-- customer is billed and locked out at the same time. Pro now carries every
-- feature Advance did, including forecasting, so this costs them nothing.
--
-- price_inr and paid_months are left exactly as they were. Those are the
-- billing record of what was actually charged, and rewriting history to match
-- today's price list would destroy the only evidence of what a customer paid.

-- ---------------------------------------------------------------------------
-- STEP 1 — look before you change anything.
-- Run this on its own first and read the result.
-- ---------------------------------------------------------------------------
select plan,
       status,
       count(*) as rows,
       min(created_at) as oldest,
       max(created_at) as newest
  from public.subscriptions
 group by plan, status
 order by plan, status;

-- ---------------------------------------------------------------------------
-- STEP 2 — the move itself.
-- ---------------------------------------------------------------------------
update public.subscriptions
   set plan = 'pro'
 where plan = 'advance';

-- ---------------------------------------------------------------------------
-- STEP 3 — confirm. Both queries should return zero rows.
-- ---------------------------------------------------------------------------
select count(*) as still_on_advance
  from public.subscriptions
 where plan = 'advance';

select id, company_id, plan, status
  from public.subscriptions
 where plan not in ('basic', 'pro');

-- ---------------------------------------------------------------------------
-- STEP 4 — stop the retired tier coming back.
--
-- The app rejects it, but the database should refuse it too: a constraint is
-- the one check that still holds if a future code path forgets to validate.
--
-- What was actually here before this ran:
--   CHECK (plan = ANY (ARRAY['basic', 'advance', 'ultra']))
--
-- 'pro' was missing. The table was built around basic/advance/ultra while the
-- app has always used basic/pro, so every Pro subscription would have failed
-- this constraint: Razorpay captures the money, the insert is rejected, and
-- the customer sees "Payment received, but the plan could not be activated."
-- It was never hit only because nobody had paid yet.
-- ---------------------------------------------------------------------------
alter table public.subscriptions
  drop constraint if exists subscriptions_plan_check;

alter table public.subscriptions
  add constraint subscriptions_plan_check
  check (plan in ('basic', 'pro'));
