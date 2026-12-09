-- Project documents shared across project teammates and visible to org admin
create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  uploaded_by_email text,
  uploaded_by_name text,
  file_name text not null,
  file_url text,
  file_size text,
  created_at timestamptz not null default now()
);

alter table public.project_documents enable row level security;

create policy "Authenticated users can manage project_documents"
  on public.project_documents for all to authenticated using (true) with check (true);
