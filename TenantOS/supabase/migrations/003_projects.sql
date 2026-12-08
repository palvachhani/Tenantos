-- Projects and Tasks tables
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  status text not null default 'Active',
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.employee_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  employee_id uuid references public.employees(id) on delete set null,
  title text not null,
  priority text not null default 'Medium',
  due_date date,
  status text not null default 'Pending',
  created_at timestamptz not null default now()
);

alter table public.employee_tasks
  add column if not exists project_id uuid references public.projects(id) on delete cascade;

alter table public.projects enable row level security;
alter table public.employee_tasks enable row level security;

create policy "Authenticated users can manage projects"
  on public.projects for all to authenticated using (true) with check (true);

create policy "Authenticated users can manage employee_tasks"
  on public.employee_tasks for all to authenticated using (true) with check (true);
