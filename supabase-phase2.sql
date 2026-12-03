-- Orders (online payments) and testimonials. Run once in Supabase -> SQL Editor.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  tx_ref text unique not null,
  flw_id bigint,
  package text,
  amount numeric,
  currency text default 'NGN',
  customer_name text,
  customer_email text,
  status text not null default 'paid',
  created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders for select to authenticated using (true);
drop policy if exists "admins update orders" on public.orders;
create policy "admins update orders" on public.orders for update to authenticated using (true) with check (true);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,
  quote text not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
-- Visitors can read published testimonials; only signed-in admins can change them.
drop policy if exists "public read testimonials" on public.testimonials;
create policy "public read testimonials" on public.testimonials for select to anon, authenticated using (published = true);
drop policy if exists "admins read all testimonials" on public.testimonials;
create policy "admins read all testimonials" on public.testimonials for select to authenticated using (true);
drop policy if exists "admins write testimonials" on public.testimonials;
create policy "admins write testimonials" on public.testimonials for all to authenticated using (true) with check (true);
