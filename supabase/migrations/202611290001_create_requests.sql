create table public.requests (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('enquire', 'sell', 'contact')),
  name text not null,
  email text not null,
  phone text not null,
  property_id text,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.requests enable row level security;
revoke all on table public.requests from public, anon, authenticated;
grant insert on table public.requests to service_role;
