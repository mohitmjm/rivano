create table public.rivano_records (
  bucket text not null,
  key text not null,
  data jsonb not null,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (bucket, key)
);

alter table public.rivano_records enable row level security;
revoke all on public.rivano_records from public, anon, authenticated;
grant select, insert, update on public.rivano_records to service_role;

insert into public.rivano_records (bucket, key, data, created_at)
select 'lead', 'legacy-' || id, to_jsonb(requests) || '{"status":"New"}', created_at
from public.requests
on conflict do nothing;
