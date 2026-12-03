-- Leads from the website voice agent. Run once in Supabase -> SQL Editor.
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  call_id bigint unique,
  source text not null default 'voice',
  name text,
  business text,
  package_interest text,
  whatsapp text,
  email text,
  need text,
  summary text,
  transcript jsonb,
  duration_seconds integer,
  has_contact boolean not null default false,
  status text not null default 'new' check (status in ('new','contacted','won','lost')),
  note text,
  created_at timestamptz not null default now()
);

alter table public.leads add column if not exists email text;

create index if not exists leads_created_idx on public.leads (created_at desc);

alter table public.leads enable row level security;

-- The public site cannot read or write leads. The webhook (/api/thunderphone-webhook) writes with the
-- server-only service role key. Signed-in admins can read and manage them in the dashboard.
drop policy if exists "admins read leads" on public.leads;
create policy "admins read leads" on public.leads for select to authenticated using (true);
drop policy if exists "admins update leads" on public.leads;
create policy "admins update leads" on public.leads for update to authenticated using (true) with check (true);
drop policy if exists "admins delete leads" on public.leads;
create policy "admins delete leads" on public.leads for delete to authenticated using (true);
