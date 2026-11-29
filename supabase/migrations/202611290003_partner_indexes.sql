create index if not exists rivano_records_bucket_recent_idx
  on public.rivano_records (bucket, created_at desc, key);
create index if not exists rivano_partner_lead_assignment_idx
  on public.rivano_records ((data ->> 'assigned')) where bucket = 'lead';
create index if not exists rivano_partner_lead_property_idx
  on public.rivano_records ((data ->> 'property_id')) where bucket = 'lead';
create index if not exists rivano_partner_listing_owner_idx
  on public.rivano_records ((data ->> 'owner')) where bucket = 'listing';
create index if not exists rivano_partner_listing_broker_idx
  on public.rivano_records ((data ->> 'broker')) where bucket = 'listing';
