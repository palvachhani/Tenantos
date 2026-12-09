-- Add extended organization profile columns to public.organizations
alter table public.organizations
  add column if not exists team_size text,
  add column if not exists phone text,
  add column if not exists website text,
  add column if not exists country text,
  add column if not exists timezone text,
  add column if not exists address text,
  add column if not exists tax_id text;
