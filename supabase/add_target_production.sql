-- Add target_production column to shift_handovers
-- Run this in Supabase SQL Editor

alter table public.shift_handovers
  add column if not exists target_production numeric not null default 0;