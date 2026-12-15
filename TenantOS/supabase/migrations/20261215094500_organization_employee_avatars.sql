alter table public.employees
  add column if not exists avatar_path text;

drop policy if exists "Organization members can view employee profile photos"
  on storage.objects;
create policy "Organization members can view employee profile photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and (
        e.auth_user_id = auth.uid()
        or e.user_id = auth.uid()
        or exists (
          select 1
          from public.organization_members om
          where om.organization_id = e.organization_id
            and om.user_id = auth.uid()
            and lower(coalesce(om.status, 'active')) = 'active'
        )
      )
  )
);

drop policy if exists "Organization admins can upload employee profile photos"
  on storage.objects;
create policy "Organization admins can upload employee profile photos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
);

drop policy if exists "Organization admins can update employee profile photos"
  on storage.objects;
create policy "Organization admins can update employee profile photos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
)
with check (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
);

drop policy if exists "Organization admins can delete employee profile photos"
  on storage.objects;
create policy "Organization admins can delete employee profile photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'employee-avatars'
  and exists (
    select 1
    from public.employees e
    join public.organization_members om
      on om.organization_id = e.organization_id
    where e.id::text = (storage.foldername(name))[2]
      and e.organization_id::text = (storage.foldername(name))[1]
      and om.user_id = auth.uid()
      and lower(coalesce(om.status, 'active')) = 'active'
      and lower(replace(coalesce(om.role, ''), '_', ' ')) in (
        'admin',
        'owner',
        'organization admin',
        'super admin'
      )
  )
);
