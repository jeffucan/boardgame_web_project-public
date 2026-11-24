create table if not exists public.relay_rooms (
  code text primary key,
  revision integer not null default 0,
  state jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.relay_rooms enable row level security;
revoke all on public.relay_rooms from public, anon, authenticated;
grant select, insert, update, delete on public.relay_rooms to service_role;
