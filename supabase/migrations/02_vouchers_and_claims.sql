-- ============================================================
-- OiAI Homemade Chocolates - Dedicated Vouchers & Claims Tables
-- Migration: 02_vouchers_and_claims.sql
-- ============================================================

-- 1. Dedicated Vouchers Table
create table if not exists public.vouchers (
  id text primary key,
  code text not null unique,
  discount_type text not null default 'percentage', -- 'percentage' or 'fixed'
  discount_value integer not null,
  min_order_amount integer not null default 0,
  max_discount integer,
  max_claims integer not null default 50,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_vouchers_code on public.vouchers(code);
create index if not exists idx_vouchers_active on public.vouchers(is_active);

-- Enable Row Level Security (RLS)
alter table public.vouchers enable row level security;

-- Public can read active vouchers
drop policy if exists "Allow public read access to active vouchers" on public.vouchers;
create policy "Allow public read access to active vouchers"
  on public.vouchers
  for select
  using (is_active = true);

-- Service role has full access
drop policy if exists "Allow service_role full access to vouchers" on public.vouchers;
create policy "Allow service_role full access to vouchers"
  on public.vouchers
  for all
  to service_role
  using (true)
  with check (true);

-- Seed default initial vouchers
insert into public.vouchers (id, code, discount_type, discount_value, min_order_amount, max_discount, max_claims, description, is_active)
values
  ('voucher-1', 'OOPS-A7K9P2', 'percentage', 20, 499, 200, 30, '20% OFF on handcrafted chocolates', true),
  ('voucher-2', 'OOPS-M4X8Q1', 'fixed', 100, 799, null, 50, 'Flat ₹100 OFF on orders above ₹799', true)
on conflict (code) do update set
  discount_type = excluded.discount_type,
  discount_value = excluded.discount_value,
  min_order_amount = excluded.min_order_amount,
  max_discount = excluded.max_discount,
  max_claims = excluded.max_claims,
  description = excluded.description,
  is_active = excluded.is_active;

-- 2. Dedicated Voucher Claims Table
create table if not exists public.voucher_claims (
  id text primary key,
  voucher_code text not null,
  customer_name text not null,
  customer_email text not null,
  discount_summary text,
  status text not null default 'active', -- 'active' or 'scratched'
  claimed_at timestamptz not null default timezone('utc'::text, now()),
  scratched_at timestamptz,
  notes text
);

create index if not exists idx_claims_code on public.voucher_claims(voucher_code);
create index if not exists idx_claims_email on public.voucher_claims(customer_email);
create index if not exists idx_claims_status on public.voucher_claims(status);

-- Enable Row Level Security (RLS)
alter table public.voucher_claims enable row level security;

-- Public can insert new claims
drop policy if exists "Allow public insert on voucher_claims" on public.voucher_claims;
create policy "Allow public insert on voucher_claims"
  on public.voucher_claims
  for insert
  with check (true);

-- Public can read claims
drop policy if exists "Allow public read on voucher_claims" on public.voucher_claims;
create policy "Allow public read on voucher_claims"
  on public.voucher_claims
  for select
  using (true);

-- Service role has full access
drop policy if exists "Allow service_role full access to voucher_claims" on public.voucher_claims;
create policy "Allow service_role full access to voucher_claims"
  on public.voucher_claims
  for all
  to service_role
  using (true)
  with check (true);
