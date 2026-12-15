update public.project_documents d
set organization_id = p.organization_id
from public.projects p
where d.organization_id is null
  and d.project_id = p.id
  and p.organization_id is not null;

with unique_employee_organizations as (
  select
    lower(e.email) as email,
    (array_agg(distinct e.organization_id))[1] as organization_id
  from public.employees e
  where e.email is not null
    and e.organization_id is not null
  group by lower(e.email)
  having count(distinct e.organization_id) = 1
)
update public.project_documents d
set organization_id = u.organization_id
from unique_employee_organizations u
where d.organization_id is null
  and lower(d.uploaded_by_email) = u.email;

drop policy if exists "Authenticated users can manage project_documents"
  on public.project_documents;

create policy "Tenant users can view project documents"
  on public.project_documents
  for select
  to authenticated
  using (
    organization_id is not null
    and (
      exists (
        select 1
        from public.organization_members om
        where om.organization_id = project_documents.organization_id
          and om.user_id = (select auth.uid())
          and lower(coalesce(om.status, '')) = 'active'
      )
      or exists (
        select 1
        from public.employees e
        where e.organization_id = project_documents.organization_id
          and lower(coalesce(e.status, 'active')) = 'active'
          and (
            e.auth_user_id = (select auth.uid())
            or e.user_id = (select auth.uid())
            or lower(e.email) = lower((select auth.jwt() ->> 'email'))
          )
          and (
            lower(e.email) = lower((select auth.jwt() ->> 'email'))
            or exists (
              select 1
              from public.employee_tasks et
              where et.employee_id = e.id
                and et.project_id = project_documents.project_id
            )
          )
      )
    )
  );

create policy "Tenant users can upload project documents"
  on public.project_documents
  for insert
  to authenticated
  with check (
    organization_id is not null
    and lower(coalesce(uploaded_by_email, '')) =
      lower(coalesce((select auth.jwt() ->> 'email'), ''))
    and (
      project_id is null
      or exists (
        select 1
        from public.projects p
        where p.id = project_documents.project_id
          and p.organization_id = project_documents.organization_id
      )
    )
    and (
      exists (
        select 1
        from public.organization_members om
        where om.organization_id = project_documents.organization_id
          and om.user_id = (select auth.uid())
          and lower(coalesce(om.status, '')) = 'active'
      )
      or exists (
        select 1
        from public.employees e
        where e.organization_id = project_documents.organization_id
          and lower(coalesce(e.status, 'active')) = 'active'
          and (
            e.auth_user_id = (select auth.uid())
            or e.user_id = (select auth.uid())
            or lower(e.email) = lower((select auth.jwt() ->> 'email'))
          )
          and (
            project_documents.project_id is null
            or exists (
              select 1
              from public.employee_tasks et
              where et.employee_id = e.id
                and et.project_id = project_documents.project_id
            )
          )
      )
    )
  );
