-- Missing organization tables for TenantOS
-- Run this in your Supabase SQL Editor

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  head_name text,
  open_roles integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.recruitment_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  title text not null,
  department text,
  location text default 'Remote',
  employment_type text default 'Full-time',
  status text not null default 'Open',
  created_at timestamptz not null default now()
);

create table if not exists public.recruitment_candidates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  job_id uuid references public.recruitment_jobs(id) on delete set null,
  full_name text not null,
  email text not null,
  stage text not null default 'Applied',
  created_at timestamptz not null default now()
);

create table if not exists public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  employee_id uuid references public.employees(id) on delete cascade,
  reviewer_name text,
  period text not null,
  rating numeric(3, 1),
  status text not null default 'Pending',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  title text not null,
  message text not null,
  audience text not null default 'All',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.departments enable row level security;
alter table public.recruitment_jobs enable row level security;
alter table public.recruitment_candidates enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.notifications enable row level security;

create policy "Authenticated users can manage departments"
  on public.departments for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage recruitment_jobs"
  on public.recruitment_jobs for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage recruitment_candidates"
  on public.recruitment_candidates for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage performance_reviews"
  on public.performance_reviews for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage notifications"
  on public.notifications for all to authenticated using (true) with check (true);
