-- ============================================================
-- OiAI Homemade Chocolates - Vouchers Schema & Seed Data
-- ============================================================

create table if not exists public.vouchers (
  id text primary key,
  code text not null unique,
  discount_type text not null default 'percentage', -- 'percentage' or 'fixed'
  discount_value integer not null,
  min_order_amount integer not null default 0,
  max_discount integer,
  description text,
  is_active boolean not null default true,
  usage_count integer not null default 0,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_vouchers_code on public.vouchers(code);
create index if not exists idx_vouchers_active on public.vouchers(is_active);

-- Enable Row Level Security (RLS)
alter table public.vouchers enable row level security;

-- Public can read active vouchers
create policy "Allow public read access to active vouchers"
  on public.vouchers
  for select
  using (is_active = true);

-- Service role has full access
create policy "Allow service_role full access to vouchers"
  on public.vouchers
  for all
  using (true)
  with check (true);

-- Seed initial vouchers from storefront
insert into public.vouchers (id, code, discount_type, discount_value, min_order_amount, max_discount, description, is_active)
values
  ('voucher-1', 'OOPS-A7K9P2', 'percentage', 20, 499, 200, '20% OFF on handcrafted chocolates', true),
  ('voucher-2', 'OOPS-M4X8Q1', 'fixed', 100, 799, null, 'Flat ₹100 OFF on orders above ₹799', true)
on conflict (code) do nothing;


-- 2. VOUCHER REDEMPTIONS TABLE (Admin scratch-off log)
create table if not exists public.voucher_redemptions (
  id text primary key,
  customer_email text not null,
  voucher_code text not null,
  notes text,
  status text not null default 'redeemed',
  redeemed_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_redemptions_email on public.voucher_redemptions(customer_email);
create index if not exists idx_redemptions_code on public.voucher_redemptions(voucher_code);

-- Enable RLS
alter table public.voucher_redemptions enable row level security;

create policy "Allow service_role full access to voucher_redemptions"
  on public.voucher_redemptions
  for all
  using (true)
  with check (true);
